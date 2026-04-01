"use client";

import { useState, useEffect } from "react";

interface Device {
  id: string;
  type: string;
  model: string;
}

export default function Home() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null);
  const [log, setLog] = useState<string[]>([]);

  const fetchDevices = async () => {
    setLoading(true);
    try {
      const res = await fetch("http://localhost:3001/devices");
      const data = await res.json();
      setDevices(data.devices || []);
    } catch (error) {
      console.error("Failed to fetch devices", error);
      addToLog("Erreur: Impossible de contacter le serveur.");
    } finally {
      setLoading(false);
    }
  };

  const addToLog = (message: string) => {
    setLog((prev) => [`[${new Date().toLocaleTimeString()}] ${message}`, ...prev]);
  };

  useEffect(() => {
    fetchDevices();
  }, []);

  const [selectedApp, setSelectedApp] = useState<string | null>(null);
  const [balance, setBalance] = useState<{ amount: number; currency: string; lastUpdated: string } | null>(null);

  const fetchBalance = async (deviceId: string) => {
    try {
      const res = await fetch("http://localhost:3001/balance", {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deviceId, appName: 'MyFin' })
      });
      const data = await res.json();
      if (data.amount !== undefined) {
        setBalance(data);
        addToLog(`Solde mis à jour: ${data.amount} ${data.currency}`);
      }
    } catch (e) {
      console.error("Failed to fetch balance", e);
    }
  };

  const handleAppSelect = async (appName: string) => {
    setSelectedApp(appName);
    addToLog(`Lancement de ${appName}...`);

    if (selectedDevice) {
      try {
        // Specific call for MyFin to use the automation module
        if (appName === 'MyFin') {
          const res = await fetch("http://localhost:3001/launch-app", {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ deviceId: selectedDevice.id, appName: 'MyFin' })
          });
          const data = await res.json();
          if (data.success) {
            addToLog(`Succès: ${data.message}`);
            // Fetch balance after launching
            fetchBalance(selectedDevice.id);
          } else {
            addToLog(`Erreur: ${data.error}`);
          }
        } else {
          // Fallback/Simulated for others
          addToLog(`Application ${appName} prête (Simulation)`);
        }
      } catch (e) {
        console.error(e);
        addToLog("Erreur de communication avec le serveur");
      }
    }
  };

  const [pendingTransfer, setPendingTransfer] = useState({ iban: '', amount: '', name: '', surname: '' });
  const [detectedCountry, setDetectedCountry] = useState<string | null>(null);

  const handleIbanChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const iban = e.target.value.toUpperCase();
    setPendingTransfer({ ...pendingTransfer, iban });

    if (iban.length >= 2) {
      const code = iban.substring(0, 2);
      const countries: { [key: string]: string } = {
        'FR': 'France', 'DE': 'Allemagne', 'BG': 'Bulgarie', 'LT': 'Lituanie',
        'GB': 'Royaume-Uni', 'ES': 'Espagne', 'IT': 'Italie', 'BE': 'Belgique'
      };
      setDetectedCountry(countries[code] || 'Inconnu');
    } else {
      setDetectedCountry(null);
    }
  };

  const [transferStatus, setTransferStatus] = useState<{ loading: boolean; result?: any } | null>(null);

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDevice) return;

    addToLog(`[AGENT] Démarrage du virement vers ${pendingTransfer.name} (${pendingTransfer.amount}€)...`);
    setTransferStatus({ loading: true });

    try {
      const res = await fetch("http://localhost:3001/transfer/execute", {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deviceId: selectedDevice.id,
          appName: 'MyFin',
          amount: pendingTransfer.amount,
          iban: pendingTransfer.iban,
          name: pendingTransfer.name
        })
      });

      const data = await res.json();

      addToLog(`[AGENT] Terminé. Résultat: ${data.success ? 'Succès' : 'Échec'}`);
      setTransferStatus({ loading: false, result: data });

      if (data.balance) {
        setBalance({ amount: parseFloat(data.balance.replace(/[^\d.-]/g, '')), currency: 'EUR', lastUpdated: new Date().toISOString() });
      }

    } catch (e) {
      console.error(e);
      addToLog("[AGENT] Erreur critique lors de l'exécution");
      setTransferStatus({ loading: false, result: { success: false, message: "Erreur serveur" } });
    }
  };

  const handleDeviceSelect = (device: Device) => {
    setSelectedDevice(device);
    addToLog(`Appareil sélectionné: ${device.id} (${device.model})`);
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white font-sans p-8">
      <header className="mb-8 flex justify-between items-center">
        <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
          Automation Dashboard
        </h1>
        <button
          onClick={fetchDevices}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition"
        >
          Actualiser
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">

        {/* Device List */}
        <div className="col-span-1 bg-gray-800 p-6 rounded-xl border border-gray-700 h-fit">
          <h2 className="text-xl font-semibold mb-4 text-gray-200">Appareils Connectés</h2>
          {loading ? (
            <p className="text-gray-400">Recherche...</p>
          ) : devices.length === 0 ? (
            <p className="text-gray-500 italic">Aucun appareil détecté.</p>
          ) : (
            <ul className="space-y-3">
              {devices.map((device) => (
                <li
                  key={device.id}
                  onClick={() => { handleDeviceSelect(device); setSelectedApp(null); }}
                  className={`p-4 rounded-lg cursor-pointer transition border ${selectedDevice?.id === device.id
                    ? "bg-blue-900/40 border-blue-500"
                    : "bg-gray-700/50 border-transparent hover:bg-gray-700"
                    }`}
                >
                  <div className="font-medium text-blue-200">{device.model}</div>
                  <div className="text-sm text-gray-400 font-mono">{device.id}</div>
                  <div className="text-xs text-green-400 mt-1 uppercase">{device.type}</div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Action Panel */}
        <div className="col-span-1 md:col-span-2 space-y-6">
          {selectedDevice ? (
            <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
              <h2 className="text-xl font-semibold mb-6 flex items-center gap-2 justify-between">
                <div className="flex items-center gap-2">
                  <span>Contrôle:</span>
                  <span className="text-blue-400">{selectedDevice.model}</span>
                </div>
                {selectedApp && (
                  <button onClick={() => setSelectedApp(null)} className="text-sm text-gray-400 hover:text-white">
                    ← Retour
                  </button>
                )}
              </h2>

              {!selectedApp ? (
                <div className="grid grid-cols-2 gap-4">
                  <button onClick={() => handleAppSelect('MyFin')} className="p-4 bg-gray-700 hover:bg-gray-600 rounded-lg text-left transition group">
                    <div className="text-lg font-medium group-hover:text-white text-gray-200">Ouvrir MyFin</div>
                    <div className="text-sm text-gray-500">Lancer l'application MyFin</div>
                  </button>
                  <button onClick={() => handleAppSelect('Binance')} className="p-4 bg-gray-700 hover:bg-gray-600 rounded-lg text-left transition group">
                    <div className="text-lg font-medium group-hover:text-white text-gray-200">Ouvrir Binance</div>
                    <div className="text-sm text-gray-500">Lancer Binance App</div>
                  </button>
                  <button onClick={async () => {
                    addToLog("Inspection de l'écran en cours...");
                    if (!selectedDevice) return;
                    try {
                      const res = await fetch("http://localhost:3001/inspect", {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ deviceId: selectedDevice.id })
                      });
                      const data = await res.json();
                      if (data.success) {
                        addToLog(`Inspection sauvegardée dans: ${data.path}`);
                      } else {
                        addToLog(`Erreur inspection: ${data.error}`);
                      }
                    } catch (e) {
                      addToLog("Erreur serveur inspection");
                    }
                  }} className="p-4 bg-purple-900/50 hover:bg-purple-800/50 rounded-lg text-left transition group border border-purple-500/30">
                    <div className="text-lg font-medium group-hover:text-white text-purple-200">Inspecter UI</div>
                    <div className="text-sm text-purple-400">Capturer XML & Screenshot</div>
                  </button>
                  <button onClick={() => handleAppSelect('Shell')} className="p-4 bg-gray-700 hover:bg-gray-600 rounded-lg text-left transition group">
                    <div className="text-lg font-medium group-hover:text-white text-gray-200">Shell Custom</div>
                    <div className="text-sm text-gray-500">Exécuter commande brute</div>
                  </button>
                </div>
              ) : (
                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <div className="p-4 bg-blue-900/20 border border-blue-800 rounded-lg flex justify-between items-center">
                    <div>
                      <h3 className="text-lg font-medium text-blue-300 mb-2">MyFin - Solde Actuel</h3>
                      <div className="text-3xl font-bold text-white">
                        {balance ? `€ ${balance.amount.toFixed(2)}` : 'Chargement...'}
                        <span className="text-sm font-normal text-gray-400 ml-2">({balance ? 'Réel' : '...'})</span>
                      </div>
                      <p className="text-sm text-gray-400 mt-1">Dernière mise à jour: {balance ? new Date(balance.lastUpdated).toLocaleTimeString() : 'Jamais'}</p>
                    </div>
                    {selectedDevice && (
                      <button onClick={() => fetchBalance(selectedDevice.id)} className="bg-blue-700 hover:bg-blue-600 px-4 py-2 rounded text-sm transition">
                        Actualiser
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div>
                      <h3 className="text-lg font-medium text-gray-200 mb-4">Nouveau Virement (Agent Autonome)</h3>
                      <form onSubmit={handleTransfer} className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-400 mb-1">IBAN Bénéficiaire</label>
                          <div className="relative">
                            <input
                              type="text"
                              value={pendingTransfer.iban}
                              onChange={handleIbanChange}
                              className="w-full bg-gray-900 border border-gray-600 rounded-lg p-2.5 text-white focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono"
                              placeholder="BG..."
                            />
                            {detectedCountry && (
                              <div className="absolute right-3 top-2.5 text-xs font-bold text-blue-400 bg-blue-900/50 px-2 py-0.5 rounded">
                                {detectedCountry}
                              </div>
                            )}
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-400 mb-1">Nom du Bénéficiaire</label>
                          <input
                            type="text"
                            value={pendingTransfer.name}
                            onChange={(e) => setPendingTransfer({ ...pendingTransfer, name: e.target.value })}
                            className="w-full bg-gray-900 border border-gray-600 rounded-lg p-2.5 text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                            placeholder="Ex: John Doe"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-400 mb-1">Montant (€)</label>
                          <input
                            type="number"
                            step="0.01"
                            value={pendingTransfer.amount}
                            onChange={(e) => setPendingTransfer({ ...pendingTransfer, amount: e.target.value })}
                            className="w-full bg-gray-900 border border-gray-600 rounded-lg p-2.5 text-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                            placeholder="0.00"
                          />
                        </div>

                        <button
                          type="submit"
                          disabled={transferStatus?.loading}
                          className={`w-full font-medium py-3 rounded-lg transition flex items-center justify-center gap-2 ${transferStatus?.loading
                            ? "bg-gray-600 cursor-not-allowed"
                            : "bg-green-600 hover:bg-green-700 text-white"
                            }`}
                        >
                          {transferStatus?.loading ? (
                            <>
                              <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                              </svg>
                              Traitement en cours...
                            </>
                          ) : (
                            "Exécuter le Virement (Auto)"
                          )}
                        </button>
                      </form>
                    </div>

                    <div className="space-y-6">
                      {/* Result Panel */}
                      {transferStatus?.result && (
                        <div className={`p-4 rounded-lg border ${transferStatus.result.success ? 'bg-green-900/20 border-green-500/50' : 'bg-red-900/20 border-red-500/50'}`}>
                          <h3 className="font-bold mb-2 flex items-center gap-2">
                            {transferStatus.result.success ? "✅ Virement Réussi" : "❌ Échec"}
                          </h3>
                          <p className="text-sm text-gray-300 mb-2">{transferStatus.result.message}</p>

                          {transferStatus.result.screenshot && (
                            <div className="mt-2">
                              <p className="text-xs text-gray-500 mb-1">Preuve d'exécution :</p>
                              <img
                                src={`http://localhost:3001${transferStatus.result.screenshot}`}
                                alt="Confirmation"
                                className="w-full rounded border border-gray-700 shadow-lg"
                              />
                            </div>
                          )}

                          {transferStatus.result.balance && (
                            <div className="mt-2 pt-2 border-t border-gray-700/50 flex justify-between">
                              <span className="text-gray-400 text-sm">Nouveau Solde détecté :</span>
                              <span className="font-mono font-bold text-white">{transferStatus.result.balance}</span>
                            </div>
                          )}
                        </div>
                      )}

                      <div>
                        <h3 className="text-lg font-medium text-gray-200 mb-4">Dernières Transactions</h3>
                        <div className="bg-gray-900 rounded-lg border border-gray-700 overflow-hidden">
                          <div className="p-4 text-center text-gray-500 text-sm italic">
                            En attente de synchronisation...
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-8 p-4 bg-gray-900/50 rounded-lg border border-gray-700 border-dashed">
                <h3 className="text-sm font-medium text-gray-400 mb-2">Statut / Logs</h3>
                <div className="h-32 overflow-y-auto text-sm font-mono text-green-300 space-y-1">
                  {log.length === 0 && <span className="text-gray-600">En attente d'actions...</span>}
                  {log.map((entry, i) => (
                    <div key={i}>{entry}</div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center bg-gray-800/50 rounded-xl border border-gray-700 border-dashed text-gray-500">
              Sélectionnez un appareil pour commencer
            </div>
          )}
        </div>
      </div>
    </div >
  );
}
