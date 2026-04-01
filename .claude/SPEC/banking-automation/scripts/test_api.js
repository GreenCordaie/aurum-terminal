// No require needed for Node 18+
async function testTransfer() {
    console.log("Triggering Transfer via API...");
    try {
        const response = await fetch('http://localhost:3001/transfer/execute', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                deviceId: "OF79AYT8EE9LBAB6",
                amount: "0.01",
                iban: "BG65MYFN401210E2048688",
                name: "Test Auto"
            })
        });
        const data = await response.json();
        console.log("Response:", data);
    } catch (error) {
        console.error("Error:", error);
    }
}

testTransfer();
