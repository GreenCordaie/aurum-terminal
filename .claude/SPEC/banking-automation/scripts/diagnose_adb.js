const path = require('path');
const fs = require('fs');
const { exec } = require('child_process');

// Config
const DEVICE_ID = process.argv[2] && process.argv[2] !== "AUTO" ? process.argv[2] : null;

// Mock runCommand for standalone execution
const localAdbPath = path.join(__dirname, '../server/platform-tools', 'adb.exe');
const adbExe = fs.existsSync(localAdbPath) ? `"${localAdbPath}"` : 'adb';

const runCommand = (command) => {
    return new Promise((resolve) => {
        console.log(`> Executing: ${command}`);
        exec(command, (error, stdout, stderr) => {
            if (error) {
                console.log(`  [ERROR] Code: ${error.code}`);
                console.log(`  [ERROR] Message: ${error.message}`);
            }
            if (stdout) console.log(`  [STDOUT]:\n${stdout.trim()}`);
            if (stderr) console.log(`  [STDERR]:\n${stderr.trim()}`);
            resolve({ stdout, stderr });
        });
    });
};

const adbCommand = adbExe;

async function runDiagnosis() {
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

    console.log(`=== DIAGNOSING DEVICE: ${deviceId} ===`);

    // 1. Check Package
    await runCommand(`${adbCommand} -s ${deviceId} shell pm list packages | grep myfin`);

    // 2. Check Screen State
    await runCommand(`${adbCommand} -s ${deviceId} shell dumpsys power | grep "mWakefulness="`);

    // 3. Try Monkey (Dry Run)
    await runCommand(`${adbCommand} -s ${deviceId} shell monkey -p bg.myfin.myfin -v 1`);
}

runDiagnosis();
