import subprocess
import xml.etree.ElementTree as ET
import time
import sys
import re
import os

# Configuration
ADB_PATH = r"C:\Users\PC\Desktop\SPEC\banking-automation\server\platform-tools\adb.exe" if os.path.exists(r"C:\Users\PC\Desktop\SPEC\banking-automation\server\platform-tools\adb.exe") else "adb"

class AutoHacker:
    def __init__(self, device_id=None):
        self.device_id = device_id
        if not self.device_id:
            self.device_id = self.detect_device()
        print(f"[*] Attached to Target Device: {self.device_id}")

    def run_cmd(self, cmd):
        """Executes a shell command and returns output."""
        try:
            result = subprocess.run(cmd, shell=True, capture_output=True, text=True)
            return result.stdout.strip()
        except Exception as e:
            print(f"[!] Execution failed: {e}")
            return ""

    def adb_shell(self, cmd):
        return self.run_cmd(f'"{ADB_PATH}" -s {self.device_id} shell "{cmd}"')

    def detect_device(self):
        print("[*] Scanning for USB devices...")
        out = self.run_cmd(f'"{ADB_PATH}" devices')
        lines = out.split('\n')
        for line in lines:
            if "\tdevice" in line:
                return line.split('\t')[0]
        print("[!] No device found. Connect via USB debugging.")
        sys.exit(1)

    def dump_hierarchy(self):
        """Dumps the current UI XML hierarchy from the device."""
        print("[*] Injecting UI analysis payload (dumping XML)...")
        temp_xml = "/data/local/tmp/hacker_dump.xml"
        self.adb_shell(f"uiautomator dump {temp_xml}")
        
        # Read content
        xml_content = self.adb_shell(f"cat {temp_xml}")
        self.adb_shell(f"rm {temp_xml}")
        
        # ADB cat sometimes returns crlf issues or empty lines
        return xml_content

    def parse_elements(self, xml_string):
        """Elegant parsing of the XML tree to find actionable nodes."""
        elements = []
        try:
            # Clean up XML string if needed (remove non-xml output from adb)
            # Find start of XML
            start = xml_string.find("<?xml")
            if start != -1:
                xml_string = xml_string[start:]
            
            root = ET.fromstring(xml_string)
            
            # Recursive search
            queue = [root]
            while queue:
                node = queue.pop(0)
                
                # Check properties
                is_clickable = node.attrib.get('clickable') == 'true'
                is_editable = node.attrib.get('focused') == 'true' or "EditText" in node.attrib.get('class', '')
                res_id = node.attrib.get('resource-id', '')
                text = node.attrib.get('text', '')
                desc = node.attrib.get('content-desc', '')
                bounds = node.attrib.get('bounds', '')

                # Heuristic Score
                score = 0
                if is_clickable: score += 10
                if is_editable: score += 20
                if "login" in text.lower() or "login" in res_id.lower(): score += 50
                if "password" in text.lower() or "password" in res_id.lower() or "form_edit_text" in res_id: score += 50
                
                # Transfer Flow Keywords
                if "transfer" in text.lower() or "virement" in text.lower(): score += 40
                if "send" in text.lower() or "envoyer" in text.lower(): score += 35
                if "beneficiary" in text.lower() or "bénéficiaire" in text.lower(): score += 35
                if "add" in text.lower() or "next" in text.lower(): score += 30
                
                # Field Keywords
                if "amount" in text.lower() or "montant" in text.lower(): score += 40
                if "iban" in text.lower() or "account" in text.lower(): score += 40
                if "name" in text.lower() or "nom" in text.lower(): score += 30
                if "reference" in text.lower(): score += 20

                if score > 0:
                    elements.append({
                        'type': node.attrib.get('class', 'unknown').split('.')[-1],
                        'id': res_id,
                        'text': text,
                        'desc': desc,
                        'bounds': bounds,
                        'score': score,
                        'actionable': is_clickable or is_editable
                    })

                # Add children
                queue.extend(list(node))
                
        except ET.ParseError:
            print("[!] Failed to parse XML. Screen might be transitioning.")

        # Sort by importance (score)
        return sorted(elements, key=lambda x: x['score'], reverse=True)

    def analyze_scene(self):
        """The 'Brain' of the operation."""
        print("\n[*] Analyzing Scene Architecture...")
        xml = self.dump_hierarchy()
        elements = self.parse_elements(xml)
        
        print(f"[*] Identified {len(elements)} actionable vectors.")
        
        print("\n--- [ HIGH VALUE TARGETS ] ---")
        for i, el in enumerate(elements[:5]):
            print(f"{i+1}. [{el['type']}] {el['text']} (ID: {el['id']}) - Score: {el['score']}")
            
        return elements

    def get_center(self, bounds):
        # bounds="[x1,y1][x2,y2]"
        try:
            coords = re.findall(r"\d+", bounds)
            x1, y1, x2, y2 = map(int, coords)
            return (x1 + x2) // 2, (y1 + y2) // 2
        except:
            return None

    def tap(self, bounds):
        center = self.get_center(bounds)
        if center:
            print(f"[*] Tapping at {center}...")
            self.adb_shell(f"input tap {center[0]} {center[1]}")
            time.sleep(2) # Wait for animation

    def input_text(self, text):
        print(f"[*] Typing payload: {text}...")
        escaped = text.replace(" ", "%s")
        self.adb_shell(f"input text {escaped}")
        time.sleep(1)
        self.adb_shell("input keyevent 66") # Enter
        time.sleep(1)

    def wake_unlock(self):
        print("[*] Waking device...")
        self.adb_shell("input keyevent KEYCODE_WAKEUP")
        time.sleep(1)
        print("[*] Attempting unlock (Swipe)...")
        self.adb_shell("input swipe 500 2000 500 500 300")
        time.sleep(1)

    def clear_field(self):
        # Move to end and delete (assuming max 20 chars)
        self.adb_shell(f"input keyevent 123 ({' 67' * 20})") # 123=MoveEnd, 67=Del. 
        # Actually shell loop is better or just repeat
        self.adb_shell("input keyevent 123")
        for _ in range(20):
            self.adb_shell("input keyevent 67")

    def launch_app(self, package_name):
        print(f"[*] Launching Target: {package_name}...")
        # Use monkey with LAUNCHER category to avoid random inputs
        self.adb_shell(f"monkey -p {package_name} -c android.intent.category.LAUNCHER 1")
        time.sleep(5) # Wait for app to load

    def take_screenshot(self, filename="confirm.png"):
        remote_path = f"/sdcard/{filename}"
        local_path = os.path.join(os.getcwd(), "public", "screenshots", filename)
        
        # Ensure dir exists
        os.makedirs(os.path.dirname(local_path), exist_ok=True)
        
        self.adb_shell(f"screencap -p {remote_path}")
        self.run_cmd(f'"{ADB_PATH}" -s {self.device_id} pull "{remote_path}" "{local_path}"')
        self.adb_shell(f"rm {remote_path}")
        return f"/screenshots/{filename}"

    def auto_interact(self, target_details):
        """Executes the transfer flow based on arguments."""
        result = {
            "success": False, 
            "message": "Init", 
            "balance": "Unknown", 
            "screenshot": None,
            "transactions": []
        }

        # 1. Wake & Unlock
        self.wake_unlock()
        
        # 2. Ensure App is Running
        self.launch_app("bg.myfin.myfin")

        step = 0
        max_steps = 20
        flow_completed = False
        
        while step < max_steps:
            # Analyze
            elements = self.analyze_scene()
            
            if not elements:
                time.sleep(2)
                continue

            top_target = elements[0]
            
            # --- LOGIC MAPPING ---
            
            # 1. Login Logic
            if "login" in top_target['text'].lower() and top_target['actionable']:
                 self.tap(top_target['bounds'])
            
            elif "password" in top_target['text'].lower() or "password" in top_target['id'].lower() or "form_edit_text" in top_target['id']:
                print("[*] ACTION: Found Password Field. Focusing...")
                self.tap(top_target['bounds'])
                time.sleep(1)
                self.clear_field()
                self.input_text("Karim.1989")
                self.adb_shell("input keyevent 111") # Hide Keyboard

            # 2. Balance Check (Heuristic)
            # If we see "EUR" and a number, it's likely the balance
            for el in elements:
                if "eur" in el['text'].lower() and re.search(r'\d', el['text']):
                    result['balance'] = el['text']

            # 3. Transfer Flow
            if target_details['amount'] and "amount" in top_target['text'].lower():
                self.tap(top_target['bounds'])
                self.input_text(target_details['amount'])
                self.adb_shell("input keyevent 111")
            
            elif target_details['iban'] and "iban" in top_target['text'].lower():
                self.tap(top_target['bounds'])
                self.input_text(target_details['iban'])
                self.adb_shell("input keyevent 111")

            elif target_details['name'] and "name" in top_target['text'].lower():
                self.tap(top_target['bounds'])
                self.input_text(target_details['name'])
                self.adb_shell("input keyevent 111")
            
            # 4. General Navigation (Next/Send/Add)
            elif top_target['actionable']:
                if "send" in top_target['text'].lower() or "add" in top_target['text'].lower():
                     # This is likely the final step
                     self.tap(top_target['bounds'])
                     time.sleep(5) # Wait for processing
                     flow_completed = True
                     result['message'] = "Transfer Initiated"
                     break
                else:
                    self.tap(top_target['bounds'])

            step += 1
            time.sleep(2)

        # Finalize
        screenshot_url = self.take_screenshot(f"transfer_{int(time.time())}.png")
        result['screenshot'] = screenshot_url
        result['success'] = flow_completed
        
        # JSON Output for Node.js
        import json
        print("JSON_START")
        print(json.dumps(result))
        print("JSON_END")

if __name__ == "__main__":
    # Parsing CLI Arguments
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("--amount", help="Amount to transfer")
    parser.add_argument("--iban", help="Beneficiary IBAN")
    parser.add_argument("--name", help="Beneficiary Name")
    args = parser.parse_args()

    details = {
        "amount": args.amount,
        "iban": args.iban,
        "name": args.name
    }
    
    bot = AutoHacker()
    bot.auto_interact(details)
