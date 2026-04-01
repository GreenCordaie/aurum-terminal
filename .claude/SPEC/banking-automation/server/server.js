const express = require('express');
const cors = require('cors');
const { exec } = require('child_process');

const app = express();
const port = 3001;

app.use(cors());
app.use(express.json());

// ADB configuration
const path = require('path');
const fs = require('fs');

const localAdbPath = path.join(__dirname, 'platform-tools', 'adb.exe');
const adbCommand = fs.existsSync(localAdbPath) ? `"${localAdbPath}"` : 'adb';

console.log(`Using ADB: ${adbCommand}`);

// Helper function to execute shell commands
const runCommand = (command) => {
    return new Promise((resolve, reject) => {
        exec(command, (error, stdout, stderr) => {
            if (error) {
                console.warn(`Error executing command: ${command}`, error);
                // Return stderr if available, or error message
                resolve({ stdout: stdout ? stdout.trim() : '', stderr: stderr ? stderr.trim() : error.message, error });
            } else {
                resolve({ stdout: stdout ? stdout.trim() : '', stderr: stderr ? stderr.trim() : '', error: null });
            }
        });
    });
};

// Route to list connected devices
app.get('/devices', async (req, res) => {
    try {
        const { stdout } = await runCommand(`${adbCommand} devices`);
        const lines = stdout.split('\n').slice(1); // Skip first line "List of devices attached"
        const devices = lines
            .filter(line => line.trim() !== '')
            .map(line => {
                const [id, type] = line.split('\t');
                return { id, type, model: 'Unknown' }; // Model fetch can be added later
            });

        // Enhance with model info if possible
        for (let device of devices) {
            if (device.type === 'device') {
                try {
                    const { stdout: model } = await runCommand(`adb -s ${device.id} shell getprop ro.product.model`);
                    device.model = model;
                } catch (e) {
                    console.error(`Failed to get model for ${device.id}`);
                }
            }
        }

        res.json({ devices });
    } catch (error) {
        res.status(500).json({ error: 'Failed to list devices' });
    }
});

// Route to execute ADB shell command
app.post('/shell', async (req, res) => {
    const { deviceId, command } = req.body;
    if (!deviceId || !command) {
        return res.status(400).json({ error: 'Missing deviceId or command' });
    }

    try {
        const { stdout, stderr, error } = await runCommand(`adb -s ${deviceId} shell "${command}"`);
        if (error) {
            return res.status(500).json({ output: stdout, error: stderr });
        }
        res.json({ output: stdout });
    } catch (error) {
        res.status(500).json({ error: 'Command execution failed' });
    }
});

const MyFinModule = require('./modules/MyFinModule');

// Route to launch app (Automation)
app.post('/launch-app', async (req, res) => {
    const { deviceId, appName } = req.body;
    if (!deviceId || !appName) {
        return res.status(400).json({ error: 'Missing deviceId or appName' });
    }

    try {
        let module;
        if (appName === 'MyFin') {
            module = new MyFinModule(deviceId, runCommand, adbCommand);
        } else {
            return res.status(404).json({ error: 'App module not found' });
        }

        const result = await module.launchApp();
        res.json(result);
    } catch (error) {
        console.error("Launch app error:", error);
        res.status(500).json({ error: 'Failed to launch app' });
    }
});

// Route to get balance (Automation)
app.post('/balance', async (req, res) => {
    const { deviceId, appName } = req.body;
    if (!deviceId || !appName) {
        return res.status(400).json({ error: 'Missing deviceId or appName' });
    }

    try {
        let module;
        if (appName === 'MyFin') {
            module = new MyFinModule(deviceId, runCommand, adbCommand);
        } else {
            return res.status(404).json({ error: 'App module not found' });
        }

        const result = await module.readBalance();
        res.json(result);
    } catch (error) {
        console.error("Balance error:", error);
        res.status(500).json({ error: 'Failed to read balance' });
    }
});

// Route to simulate transfer (Automation)
app.post('/transfer', async (req, res) => {
    const { deviceId, appName, details } = req.body;

    // Validate request... 

    try {
        let module;
        if (appName === 'MyFin') {
            module = new MyFinModule(deviceId, runCommand, adbCommand);
        } else {
            return res.status(404).json({ error: 'App module not found' });
        }

        const result = await module.startTransfer(details);
        res.json(result);
    } catch (error) {
        console.error("Transfer error:", error);
        res.status(500).json({ error: 'Transfer simulation failed' });
    }
});

// Route to inspect screen (XML + PNG)
app.post('/inspect', async (req, res) => {
    const { deviceId } = req.body;
    if (!deviceId) return res.status(400).json({ error: 'Missing deviceId' });

    try {
        const timestamp = Date.now();
        const dumpPath = `/sdcard/window_dump_${timestamp}.xml`;
        const pngPath = `/sdcard/screen_${timestamp}.png`;

        // 1. Dump UI Hierarchy
        await runCommand(`${adbCommand} -s ${deviceId} shell uiautomator dump ${dumpPath}`);
        // 2. Capture Screenshot
        await runCommand(`${adbCommand} -s ${deviceId} shell screencap -p ${pngPath}`);

        // 3. Pull files to server
        const localDir = path.join(__dirname, 'inspections', deviceId, String(timestamp));
        fs.mkdirSync(localDir, { recursive: true });

        await runCommand(`${adbCommand} -s ${deviceId} pull ${dumpPath} "${path.join(localDir, 'hierarchy.xml')}"`);
        await runCommand(`${adbCommand} -s ${deviceId} pull ${pngPath} "${path.join(localDir, 'screen.png')}"`);

        // 4. Cleanup on device
        await runCommand(`${adbCommand} -s ${deviceId} shell rm ${dumpPath} ${pngPath}`);

        res.json({ success: true, path: localDir });
    } catch (error) {
        console.error("Inspection error:", error);
        res.status(500).json({ error: 'Failed to inspect screen' });
    }
});

// Route to execute Autonomous Python Agent
app.post('/transfer/execute', async (req, res) => {
    const { deviceId, amount, iban, name } = req.body;
    console.log(`[API] Requested Transfer: ${amount} to ${name} (${iban}) on ${deviceId}`);

    if (!deviceId || !amount || !iban || !name) {
        return res.status(400).json({ error: 'Missing parameters (deviceId, amount, iban, name)' });
    }

    // Path to python script
    const scriptPath = path.join(__dirname, '../scripts/autonomous_crawler.py');
    const command = `python "${scriptPath}" --amount "${amount}" --iban "${iban}" --name "${name}"`;

    console.log(`[API] Spawning Agent: ${command}`);

    try {
        // Run Python script
        exec(command, { cwd: path.join(__dirname, '../') }, (error, stdout, stderr) => {
            if (error) {
                console.error(`[API] Agent Error: ${error.message}`);
                console.error(`[API] Agent Stderr: ${stderr}`);
                return res.status(500).json({ error: 'Agent execution failed', details: stderr });
            }

            console.log(`[API] Agent Output received.`);

            // Parse Output for JSON block
            try {
                const jsonMatch = stdout.match(/JSON_START\s*([\s\S]*?)\s*JSON_END/);
                if (jsonMatch && jsonMatch[1]) {
                    const result = JSON.parse(jsonMatch[1]);
                    return res.json(result);
                } else {
                    console.warn("[API] No JSON block found in agent output.");
                    // Fallback: return raw stdout
                    return res.json({ success: false, message: "Agent finished but returned no structured data.", raw_output: stdout });
                }
            } catch (parseError) {
                console.error("[API] Failed to parse agent JSON:", parseError);
                return res.status(500).json({ error: 'Invalid agent response', raw_output: stdout });
            }
        });
    } catch (e) {
        console.error("[API] Execution Exception:", e);
        res.status(500).json({ error: 'Server exception during execution' });
    }
});

app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
    console.log('ADB server checking...');
    runCommand(`${adbCommand} start-server`).then(() => console.log('ADB server started'));
});
