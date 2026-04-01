const MyFinModule = require('../server/modules/MyFinModule');
const path = require('path');
const fs = require('fs');
const { exec } = require('child_process');

// Config
let DEVICE_ID = process.argv[2];
let PIN = process.argv[3];

// Handle case where only PIN is provided (argv[2]) and device is auto-detected
if (DEVICE_ID === "AUTO") {
    DEVICE_ID = null;
} else if (DEVICE_ID && !PIN && !DEVICE_ID.includes('device')) {
    // Assume first arg is PIN if it doesn't look like a device ID
    PIN = DEVICE_ID;
    DEVICE_ID = null;
}
// Default PIN
PIN = PIN || "0000";
const IBAN = "BG65MYFN401210E2048688"; // Test IBAN
const NAME = "TEST RECIPIENT";
const AMOUNT = "0.01";

// Mock runCommand/adbCommand for standalone execution
const localAdbPath = path.join(__dirname, '../server/platform-tools', 'adb.exe');
const adbExe = fs.existsSync(localAdbPath) ? `"${localAdbPath}"` : 'adb';

const runCommand = (command) => {
    return new Promise((resolve) => {
        exec(command, (error, stdout, stderr) => {
            if (error) console.warn(error.message);
            resolve({ stdout: stdout ? stdout.trim() : '', stderr: stderr ? stderr.trim() : '', error: null });
        });
    });
};

const adbCommand = adbExe;

async function runTest() {
    let deviceId = DEVICE_ID;

    if (!deviceId) {
        console.log("No device ID provided, detecting...");
        const { stdout } = await runCommand(`${adbCommand} devices`);
        const lines = stdout.split('\n').filter(l => l.includes('\tdevice'));
        if (lines.length > 0) {
            deviceId = lines[0].split('\t')[0];
            console.log(`Detected device: ${deviceId}`);
        } else {
            console.error("No device found.");
            return;
        }
    }

    const myFin = new MyFinModule(deviceId, runCommand, adbCommand);

    console.log("=== STARTING REAL TEST ===");
    console.log(`Device: ${deviceId}`);
    console.log(`PIN: ${PIN}`);
    console.log(`Transfer: ${AMOUNT} EUR to ${NAME} (${IBAN})`);

    try {
        const result = await myFin.executeFullTransfer(PIN, {
            name: NAME,
            iban: IBAN,
            amount: AMOUNT,
            reference: "Automated Verification Test"
        });

        console.log("=== TEST RESULT ===");
        console.log(result);

    } catch (error) {
        console.error("Test Failed:", error);
    }
}

runTest();
