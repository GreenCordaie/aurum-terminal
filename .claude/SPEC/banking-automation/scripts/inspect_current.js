const path = require('path');
const fs = require('fs');
const { exec } = require('child_process');

// Config
const DEVICE_ID = process.argv[2] || null;

// Mock runCommand for standalone execution
const localAdbPath = path.join(__dirname, '../server/platform-tools', 'adb.exe');
const adbExe = fs.existsSync(localAdbPath) ? `"${localAdbPath}"` : 'adb';

const runCommand = (command) => {
    return new Promise((resolve) => {
        exec(command, (error, stdout, stderr) => {
            if (error) console.log(`[ERROR] ${error.message}`);
            resolve({ stdout: stdout ? stdout.trim() : '', stderr: stderr ? stderr.trim() : '' });
        });
    });
};

const adbCommand = adbExe;

async function runInspection() {
    let deviceId = DEVICE_ID;

    if (!deviceId) {
        console.log("Detecting device...");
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

    console.log(`=== INSPECTING DEVICE: ${deviceId} ===`);

    const dumpPath = '/data/local/tmp/current_dump.xml';
    await runCommand(`${adbCommand} -s ${deviceId} shell uiautomator dump ${dumpPath}`);
    const { stdout } = await runCommand(`${adbCommand} -s ${deviceId} shell cat ${dumpPath}`);
    await runCommand(`${adbCommand} -s ${deviceId} shell rm ${dumpPath}`);

    console.log("=== UI DUMP ===");
    console.log(stdout);

    // Also check current package/activity
    const { stdout: activity } = await runCommand(`${adbCommand} -s ${deviceId} shell dumpsys window windows | grep -E "mCurrentFocus|mFocusedApp"`);
    console.log("=== CURRENT ACTIVITY ===");
    console.log(activity);
}

runInspection();
