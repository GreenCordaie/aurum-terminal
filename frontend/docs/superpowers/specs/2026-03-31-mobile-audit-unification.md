# Aurum Terminal — Audit Complet & Plan d'Unification
**Date:** 2026-03-31
**Scope:** Mobile (18 pages) + Desktop (14 pages) + Logique ACHAT/VENTE
**Statut:** PLAN VALIDÉ — Prêt pour exécution par agents autonomes

---

## RÉSUMÉ EXÉCUTIF

Après lecture ligne par ligne de chaque fichier, 12 problèmes critiques ont été identifiés :
- **4 pages mobile** avec boutons/logique orphelins sans backend
- **3 pages desktop** avec données mock ou boutons sans action
- **1 logique dupliquée** ACHAT/VENTE en 3 variantes incompatibles
- **1 hook partagé manquant** qui permettrait d'unifier tout le flux de création d'ordre

---

## AUDIT COMPLET — ÉTAT PAR FICHIER

### MOBILE — Pages ✅ Entièrement connectées (NE PAS TOUCHER)
| Fichier | Status | Notes |
|---|---|---|
| `mobile/dashboard/page.tsx` | ✅ | useWallets + useAnalytics + navigation ordres |
| `mobile/clients/page.tsx` | ✅ | useClients + FAB |
| `mobile/clients/[id]/page.tsx` | ✅ | useClient + QR code affiché |
| `mobile/clients/nouveau/page.tsx` | ✅ | useCreateClient 2-step form |
| `mobile/historique/page.tsx` | ✅ | useOrders + filtres + navigation |
| `mobile/wallets/page.tsx` | ✅ | useWallets + Suspense |
| `mobile/wallets/[walletType]/comptes/page.tsx` | ✅ | useWallets → transaction/nouveau |
| `mobile/transaction/[id]/page.tsx` | ✅ | useOrder + polling + StatusBadge complet |
| `mobile/transaction/confirmation/page.tsx` | ✅ | searchParams + TRANSFERT handler |
| `mobile/operation/espece/page.tsx` | ✅ | useCreateOrder + confirmation |
| `mobile/operation/transfert-interne/page.tsx` | ✅ | searchParams → confirmation |
| `mobile/analytics/page.tsx` | ✅ | useAnalytics + wallet click → /wallets |

### MOBILE — Pages 🔴 Problèmes identifiés

#### 🔴 CRITIQUE-1 : `mobile/operation/achat/page.tsx`
**Problème:** Step3 génère une référence locale `'REF-' + Math.random().toString(36)` — JAMAIS la vraie ref backend. L'ordre est créé mais le client voit une ref fictive. De plus `client: { fullName: 'Client Mobile', phone: '0000000000' }` est hardcodé — aucune saisie du vrai nom client.
**Impact:** Chaque achat crée un ordre sans identité client. Ref fictive = impossible à tracer.
**Fix:** Supprimer Step3. Ajouter champs `fullName` + `phone` (optionnels) à Step2. Sur "Confirmer" à Step2 → `createOrder` → `router.push('/mobile/transaction/${data.order.id}')`.

#### 🔴 CRITIQUE-2 : `mobile/operation/vente/page.tsx`
**Problème:** Identique à achat. Step3 sans utilité réelle. `client: { fullName: 'Client Mobile', phone: '0000000000' }` hardcodé.
**Fix:** Idem CRITIQUE-1.

#### 🟡 IMPORTANT-3 : `mobile/operation/page.tsx`
**Problème:** Section "Portfolio Summary" en bas de page affiche `14,250.45 EUR`, `BTC: 0.4521`, `ETH: 12.842` — données entièrement hardcodées. Taux de changement `+2.45%` fictif.
**Fix:** Remplacer par `useWallets()` — afficher le vrai total DZD agrégé + liste des wallets réels. Supprimer les lignes BTC/ETH qui n'existent pas dans le système.

#### 🟡 IMPORTANT-4 : `mobile/wallets/[walletType]/reseau/page.tsx`
**Problème:** `RECIPIENTS` array hardcodé avec 3 destinataires fictifs (Redotpay Card Main, Binance ID: Jean-Marc, MetaMask Office). Ces données n'ont aucun lien avec la base de données.
**Fix:** Remplacer `RECIPIENTS` par les vrais comptes du wallet depuis `useWallets()` — filtrer par `walletType`. Les `NETWORKS` statiques (BEP-20, Internal) restent en dur (c'est de la config UI).

#### 🟠 MEDIUM-5 : `mobile/settings/page.tsx`
**Problèmes multiples:**
- `GeneralTab`: 4 toggles (Platform Mode, Maintenance, Notifications) = UI pure, aucun appel API, valeurs perdues au refresh
- `TelegramTab`: stats `uptime: 99.98%`, `latency: 142ms` = mock; endpoint `/api/analytics/summary` ne retourne pas ces données
- `ApiKeysTab`: `MOCK_KEYS` = données fictives. Boutons "Revoke" et "Generate New Key" sans action. Les tokens backend (`/api/tokens`) sont des QR tokens de transaction — pas des API keys permanentes.
**Fix:**
- `GeneralTab`: Ajouter `// UI-only — local state, not persisted` et un badge "Local Only" visible
- `TelegramTab`: Remplacer stats mock par `{ label: 'Configuration', value: 'N/A' }` ou supprimer les métriques fausses. Garder les toggles en local state.
- `ApiKeysTab`: Vider `MOCK_KEYS`. Afficher un message "Aucune clé API configurée — contactez l'administrateur système." Supprimer les boutons non-fonctionnels.

### DESKTOP — Pages 🔴 Problèmes identifiés

#### 🔴 CRITIQUE-6 : `desktop/clients/page.tsx` — Drawer boutons orphelins
**Problème:**
- Bouton **"Freeze Account"** — `<button className="...">Freeze Account</button>` — aucun `onClick`, aucune action
- Bouton **"Update Details"** — idem, aucun `onClick`
Le backend a `PATCH /api/clients/:id` qui accepte `{ isActive: boolean }` — l'API existe, le frontend ne s'en sert pas.
**Fix:**
- "Freeze Account": ajouter `usePatchClient` hook dans `hooks.ts` + `onClick={() => patchClient({ id: drawer.id, isActive: false })}`. Changer le label en "Unfreeze" si `!drawer.isActive`.
- "Update Details": ouvrir un modal inline avec champs `fullName`, `phone`, `idNumber`, `iban`, `binanceId`, `redotPayId`.

#### 🟡 IMPORTANT-7 : `desktop/security/page.tsx`
**Problème:** `AUDIT_LOGS` = 6 entrées hardcodées (`Update_IP_Whitelist`, `Staff_2FA_Override`...). Le hook `useAuditLogs()` existe déjà dans `hooks.ts` et retourne les vrais logs.
**Fix:** Remplacer `AUDIT_LOGS` par `const { data } = useAuditLogs(1, 10)` + `data?.logs ?? []`. Supprimer les mocks.

#### 🟠 MEDIUM-8 : `desktop/settings/page.tsx`
**Problème:** `AUDIT_PULSE` = 3 lignes hardcodées. Hook `useAuditSummary()` existe.
`SYS_METRICS` = `Network Latency: 14ms`, `Active Sessions: 312` = mock décoratif acceptable (pas de backend pour ça).
**Fix:** Remplacer `AUDIT_PULSE` par `useAuditSummary()`. Garder `SYS_METRICS` en dur avec un commentaire.

---

## LOGIQUE DUPLIQUÉE — ACHAT/VENTE : 3 VARIANTES INCOMPATIBLES

### État actuel (problème)

```
ENTRÉE 1: /mobile/operation → Achat/Vente
  → /mobile/operation/achat → Step1(asset) → Step2(amount) → Step3(FAUSSE REF) → createOrder('Client Mobile')

ENTRÉE 2: /mobile/operation → ACHETER
  → /mobile/wallets → /mobile/wallets/[type]/comptes → /mobile/transaction/nouveau
  → Form complet (nom, IBAN, phone) → createOrder(fullName) → confirmation

ENTRÉE 3: /desktop/orders/nouveau → Acheter
  → /desktop/orders/nouveau/achat → [walletId]
  → account selection → amount + clientName + phone → createOrder → /orders/suivi/[id]
```

Ces 3 variantes créent des ordres avec des niveaux d'information client très différents. Variante 1 est la plus déficiente.

### Solution — Hook partagé `useOrderForm`

**Fichier à créer:** `src/lib/useOrderForm.ts`

```typescript
// Contrat du hook
interface UseOrderFormOptions {
  type: 'ACHAT' | 'VENTE'
  walletId: string
  accountId?: string
  currency: string
  rate: number // taux DZD par unité native
  onSuccess: (orderId: string, reference: string) => void
  onError?: (message: string) => void
}

interface UseOrderFormReturn {
  // Champs
  amount: string;        setAmount: (v: string) => void
  fullName: string;      setFullName: (v: string) => void
  phone: string;         setPhone: (v: string) => void
  recipientInfo: string; setRecipientInfo: (v: string) => void
  // Calculé
  amountNum: number
  amountDzd: number
  isValid: boolean
  // État mutation
  isPending: boolean
  error: string
  // Action
  submit: () => void
}
```

**Règles métier dans le hook:**
- `amountNum = parseFloat(amount || '0')`
- `amountDzd = amountNum * rate`
- `isValid = amountNum > 0 && !isPending`
- `fullName` vide → passe `'CLIENT PASSAGE'` à l'API (jamais `'Client Mobile'`)
- `recipientInfo` utilisé seulement si `type === 'ACHAT'` (client envoie vers nous)
- `onSuccess(orderId, reference)` appelé avec données réelles du backend

### Alignement des pages après le hook

| Page | Entrée | Changement |
|---|---|---|
| `mobile/operation/achat` | Asset wizard | Step3 supprimé. Step2 ajoute champs client. Confirm = `submit()` → `/transaction/[id]` |
| `mobile/operation/vente` | Asset wizard | Idem |
| `mobile/transaction/nouveau` | Wallet+compte | Refactored pour utiliser `useOrderForm` |
| `desktop/orders/nouveau/achat/[walletId]` | Desktop | Garder tel quel (déjà bon) — candidate pour utiliser le hook aussi mais non prioritaire |

---

## PLAN D'EXÉCUTION DÉTAILLÉ — AGENT-READY

Chaque tâche est **autonome**, **atomique**, et **testable**. Les agents exécutent dans l'ordre des phases.

---

### PHASE 0 — Hook partagé (prérequis)
**Durée estimée: 30min**

#### TÂCHE P0-A : Créer `src/lib/useOrderForm.ts`
**Fichier:** `frontend/src/lib/useOrderForm.ts` (nouveau)
**Dépendances:** `useCreateOrder` de `hooks.ts`
**Contenu:**
```typescript
'use client'
import { useState } from 'react'
import { useCreateOrder } from './hooks'

export interface OrderFormOptions {
  type: 'ACHAT' | 'VENTE'
  walletId: string
  accountId?: string
  currency: string
  rate: number
  onSuccess: (orderId: string, reference: string) => void
  onError?: (message: string) => void
}

export function useOrderForm(opts: OrderFormOptions) {
  const { mutate: createOrder, isPending } = useCreateOrder()
  const [amount, setAmount] = useState('')
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [recipientInfo, setRecipientInfo] = useState('')
  const [error, setError] = useState('')

  const amountNum = parseFloat(amount.replace(',', '.') || '0')
  const amountDzd = amountNum * opts.rate
  const isValid = amountNum > 0 && !isPending

  function submit() {
    if (!isValid) return
    setError('')
    createOrder({
      type: opts.type,
      walletId: opts.walletId,
      accountId: opts.accountId,
      amountNative: amountNum,
      rateApplied: opts.rate,
      client: {
        fullName: fullName.trim() || 'CLIENT PASSAGE',
        phone: phone.trim() || undefined,
        recipientInfo: opts.type === 'ACHAT' ? (recipientInfo.trim() || undefined) : undefined,
      },
    }, {
      onSuccess: (data) => opts.onSuccess(data.order.id, data.order.reference),
      onError: (err: any) => {
        const msg = err?.message ?? 'Erreur lors de la création de l\'ordre'
        setError(msg)
        opts.onError?.(msg)
      },
    })
  }

  return {
    amount, setAmount, fullName, setFullName,
    phone, setPhone, recipientInfo, setRecipientInfo,
    amountNum, amountDzd, isValid, isPending, error, submit,
  }
}
```

#### TÂCHE P0-B : Ajouter `usePatchClient` dans `src/lib/hooks.ts`
**Fichier:** `frontend/src/lib/hooks.ts`
**Où:** Après `useDeleteAccount` (ligne ~315)
**Contenu à ajouter:**
```typescript
// Modifier un client
export function usePatchClient() {
  const token = useToken()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }: {
      id: string;
      fullName?: string;
      phone?: string;
      idNumber?: string;
      iban?: string;
      binanceId?: string;
      redotPayId?: string;
      isActive?: boolean;
    }) => api.patch<{ client: ApiClient }>(`/api/clients/${id}`, data, token),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['clients'] }),
  })
}
```

---

### PHASE 1 — Mobile Critiques
**Durée estimée: 1h**

#### TÂCHE P1-A : Fix `mobile/operation/achat/page.tsx`
**Fichier:** `frontend/src/app/mobile/operation/achat/page.tsx`
**Changements précis:**

1. **Supprimer `Step3` component entièrement** (lignes 171-221 — la fonction `Step3`)

2. **Modifier `Step2`** — ajouter après la section `<div className="bg-surface-low rounded-xl p-4...">` de taux:
```tsx
{/* Informations client (optionnel) */}
<div className="bg-surface-low rounded-xl p-4 space-y-3">
  <p className="text-[10px] text-text-muted uppercase tracking-widest font-bold">
    Client (optionnel)
  </p>
  <input
    type="text"
    placeholder="Nom du client"
    value={fullName}
    onChange={e => setFullName(e.target.value)}
    className="w-full bg-surface-highest rounded-lg px-4 py-3 text-sm text-text-primary outline-none"
  />
  <input
    type="tel"
    placeholder="Téléphone (optionnel)"
    value={phone}
    onChange={e => setPhone(e.target.value)}
    className="w-full bg-surface-highest rounded-lg px-4 py-3 font-mono text-sm text-text-primary outline-none"
  />
</div>
```

3. **Ajouter états** `fullName`, `phone` au niveau du composant parent

4. **Modifier `next()`** — remplacer le `step < 3` par `step < 2` et le `else` par:
```typescript
else {
  if (!asset) return
  createOrder({
    type: 'ACHAT',
    walletId: asset.id,
    accountId: asset.defaultAccountId || undefined,
    amountNative: parseFloat(new Decimal(amountDzd || '0').div(new Decimal(asset.buyRate || '1')).toFixed(6)),
    rateApplied: parseFloat(asset.buyRate),
    client: {
      fullName: fullName.trim() || 'CLIENT PASSAGE',
      phone: phone.trim() || undefined,
    },
  }, {
    onSuccess: (data: any) => router.push(`/mobile/transaction/${data.order.id}`),
    onError: (err: any) => setError(err?.message ?? 'Erreur création ordre'),
  })
}
```

5. **Modifier `StepIndicator`** — changer de 3 steps à 2 steps:
```typescript
const steps = [
  { n: 1, label: 'ACTIF' },
  { n: 2, label: 'MONTANT' },
]
```

6. **Supprimer la ligne** `{step === 3 && asset && <Step3 asset={asset} amountDzd={amountDzd} />}`

7. **Modifier `canNext`**:
```typescript
const canNext =
  (step === 1 && asset !== null) ||
  (step === 2 && parseFloat(amountDzd || '0') > 0)
```

8. **Ajouter état `error`** et affichage dans le footer si `error` non vide.

9. **Modifier le bouton confirm** — label step 2: `"Créer l'ordre"` au lieu de `'Continuer'`.

**Imports à ajouter:** `useState` (pour fullName, phone, error — déjà importé), supprimer `Copy` si non utilisé.

---

#### TÂCHE P1-B : Fix `mobile/operation/vente/page.tsx`
**Fichier:** `frontend/src/app/mobile/operation/vente/page.tsx`
**Changements:** Identiques à P1-A mais avec les valeurs vente:
- Type `'VENTE'` (inchangé)
- `amountNative: parseFloat(new Decimal(amountNative || '0').toFixed(6))`
- `rateApplied: parseFloat(asset.sellRate)`
- Même 2 steps (ACTIF → MONTANT), même saisie client optionnelle
- Supprimer `Step3` function (lignes 135-157)
- Modifier `StepIndicator` → 2 steps
- Modifier `next()` → sur step 2: `createOrder` → `router.push('/mobile/transaction/[id]')`
- Modifier `canNext` → `(step === 1 && asset !== null) || (step === 2 && parseFloat(amountNative || '0') > 0)`
- Ajouter `isCreating` spinner sur le bouton (déjà importé via `useCreateOrder`)
- Supprimer les lignes `step === 3`

---

### PHASE 2 — Mobile Importants
**Durée estimée: 45min**

#### TÂCHE P2-A : Fix `mobile/operation/page.tsx` — Portfolio hardcodé
**Fichier:** `frontend/src/app/mobile/operation/page.tsx`
**Changements précis:**

1. **Ajouter imports:**
```typescript
import { useWallets } from '@/lib/hooks'
import { Loader2 } from 'lucide-react'
```

2. **Ajouter dans `OperationPage()`:**
```typescript
const { data: walletsData, isLoading } = useWallets()
const wallets = walletsData?.wallets ?? []
const totalDzd = wallets.reduce((sum, w) => sum + w.totalBalanceDzd, 0)
```

3. **Remplacer la section "Portfolio Summary Card"** (lignes 71-102 — la `<div className="mt-8 bg-surface-highest/30...">`) par:
```tsx
<div className="mt-8 bg-surface-highest/30 p-6 rounded-xl border border-surface-highest/10">
  <div className="flex justify-between items-end">
    <div className="space-y-1">
      <span className="text-[10px] font-bold text-gold uppercase tracking-[0.2em]">Solde Total</span>
      {isLoading
        ? <div className="flex items-center gap-2 mt-1"><Loader2 size={16} className="text-gold animate-spin" /><span className="text-xs text-text-muted">Chargement...</span></div>
        : <div className="flex items-baseline gap-2">
            <span className="font-mono text-3xl font-bold text-text-primary tracking-tighter">
              {totalDzd.toLocaleString('fr-DZ', { maximumFractionDigits: 0 })}
            </span>
            <span className="font-mono text-sm text-text-muted font-bold">DZD</span>
          </div>
      }
    </div>
  </div>
  <div className="mt-4 space-y-3">
    {wallets.slice(0, 4).map(w => (
      <div key={w.type} className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-gold" />
          <span className="font-mono text-xs font-bold text-text-primary">{w.currency}</span>
        </div>
        <span className="font-mono text-xs text-text-primary">
          {w.totalNative.toLocaleString('fr-DZ', { minimumFractionDigits: 2 })} {w.currency}
        </span>
      </div>
    ))}
  </div>
</div>
```

---

#### TÂCHE P2-B : Fix `mobile/wallets/[walletType]/reseau/page.tsx` — RECIPIENTS mock
**Fichier:** `frontend/src/app/mobile/wallets/[walletType]/reseau/page.tsx`
**Changements précis:**

1. **Ajouter import:** `import { useWallets } from '@/lib/hooks'`

2. **Dans `ReseauPage`**, ajouter:
```typescript
const { data: walletsData, isLoading: walletsLoading } = useWallets()
const walletData = walletsData?.wallets.find(w => w.type === walletType.toUpperCase())
const realAccounts = walletData?.accounts ?? []
```

3. **Remplacer la section "Comptes Vérifiés"** — remplacer le `.map(r => ...)` sur `RECIPIENTS` par:
```tsx
{walletsLoading
  ? <div className="flex justify-center py-4"><Loader2 size={16} className="text-gold animate-spin" /></div>
  : realAccounts.length === 0
  ? <p className="text-xs text-text-muted px-4 py-3">Aucun compte configuré pour ce réseau.</p>
  : realAccounts.map(acc => (
      <div key={acc.id}
        className="p-4 bg-surface-base rounded-xl flex items-center justify-between cursor-pointer active:scale-[0.98] transition-all">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-surface-highest rounded-lg flex items-center justify-center relative">
            <Building2 size={18} className="text-text-muted" />
            <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-success rounded-full border-2 border-surface-base flex items-center justify-center">
              <CheckCircle size={8} className="text-surface-lowest" strokeWidth={3} />
            </div>
          </div>
          <div>
            <p className="text-sm font-bold">{acc.label}</p>
            <p className="font-mono text-[10px] text-text-muted">{acc.identifier ?? '—'}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-mono text-sm font-bold text-success">
            {acc.balanceNative.toLocaleString('fr-DZ', { minimumFractionDigits: 2 })}
          </p>
          <p className="font-mono text-[10px] text-text-muted">{walletData?.currency}</p>
        </div>
      </div>
    ))
}
```

4. **Supprimer `RECIPIENTS` constant** (lignes 47-51)
5. **Ajouter imports:** `Building2, CheckCircle, Loader2` depuis lucide-react

---

#### TÂCHE P2-C : Fix `mobile/settings/page.tsx` — Données mock
**Fichier:** `frontend/src/app/mobile/settings/page.tsx`
**Changements précis:**

**GeneralTab** — Ajouter un bandeau d'info:
- Ajouter sous `<h3 className="...">System Config</h3>`:
```tsx
<div className="px-1 mb-2">
  <span className="text-[9px] text-gold-dim bg-gold/5 border border-gold/10 px-2 py-0.5 rounded font-mono uppercase tracking-wider">
    Préférences locales uniquement
  </span>
</div>
```

**TelegramTab** — Remplacer les stats mock:
- Remplacer `uptime: '99.98%'` → `value: 'N/A'`
- Remplacer `latency: '142ms'` → `value: 'N/A'`
- Remplacer le status badge `"Live"` → `"Non connecté"` avec classe `text-text-muted bg-surface-highest`

**ApiKeysTab** — Vider les mocks:
- Remplacer le contenu du `return` de `ApiKeysTab` par:
```tsx
return (
  <div className="bg-surface-base rounded-xl p-6 text-center space-y-3">
    <Key size={32} className="text-text-muted mx-auto" />
    <p className="text-sm font-bold text-text-muted uppercase tracking-wider">
      Aucune clé API configurée
    </p>
    <p className="text-xs text-text-muted leading-relaxed">
      La gestion des clés API est disponible depuis le panneau administrateur desktop.
    </p>
  </div>
)
```
- Supprimer `MOCK_KEYS` constant et tout son contenu

---

### PHASE 3 — Desktop Fixes
**Durée estimée: 1h**

#### TÂCHE P3-A : Fix `desktop/clients/page.tsx` — Boutons drawer
**Fichier:** `frontend/src/app/desktop/clients/page.tsx`
**Changements précis:**

1. **Ajouter import du hook:**
```typescript
import { useClients, usePatchClient } from '@/lib/hooks'
```

2. **Ajouter état dans `ClientsPage`:**
```typescript
const [editDrawer, setEditDrawer] = useState<ApiClient | null>(null)
const { mutate: patchClient, isPending: isPatchPending } = usePatchClient()
```

3. **Wirer "Freeze Account":**
```tsx
<button
  onClick={() => {
    if (!drawer) return
    patchClient(
      { id: drawer.id, isActive: !drawer.isActive },
      { onSuccess: (data) => setDrawer(data.client) }
    )
  }}
  disabled={isPatchPending}
  className="px-4 py-3 bg-surface-highest font-bold text-xs uppercase tracking-widest text-text-primary hover:bg-surface-variant transition-colors disabled:opacity-50"
>
  {isPatchPending ? <Loader2 size={12} className="animate-spin mx-auto" /> : drawer?.isActive ? 'Freeze Account' : 'Unfreeze Account'}
</button>
```

4. **Wirer "Update Details"** — ouvrir un drawer d'édition inline. Ajouter après la closing `</div>` du drawer principal:
```tsx
{/* Edit drawer */}
{editDrawer && (
  <EditClientDrawer
    client={editDrawer}
    onClose={() => setEditDrawer(null)}
    onSaved={(updated) => { setDrawer(updated); setEditDrawer(null) }}
  />
)}
```

5. **Créer `EditClientDrawer` component** dans le même fichier (ou dans un fichier séparé `components/desktop/modals/EditClientModal.tsx`):
```tsx
function EditClientDrawer({ client, onClose, onSaved }: {
  client: ApiClient
  onClose: () => void
  onSaved: (c: ApiClient) => void
}) {
  const { mutate: patch, isPending } = usePatchClient()
  const [form, setForm] = useState({
    fullName: client.fullName,
    phone: client.phone ?? '',
    idNumber: client.idNumber ?? '',
    iban: client.iban ?? '',
    binanceId: client.binanceId ?? '',
    redotPayId: client.redotPayId ?? '',
  })

  function save() {
    patch({
      id: client.id,
      fullName: form.fullName,
      phone: form.phone || undefined,
      idNumber: form.idNumber || undefined,
      iban: form.iban || undefined,
      binanceId: form.binanceId || undefined,
      redotPayId: form.redotPayId || undefined,
    }, {
      onSuccess: (data) => onSaved(data.client),
    })
  }

  return (
    <div className="fixed inset-0 z-[60] flex justify-end pointer-events-none">
      <div className="absolute inset-0 bg-black/60 pointer-events-auto" onClick={onClose} />
      <div className="w-full max-w-md h-full bg-surface-base/95 backdrop-blur-xl pointer-events-auto flex flex-col shadow-[0px_0px_100px_rgba(0,0,0,0.8)]">
        <div className="p-6 border-b border-surface-highest flex items-center justify-between">
          <h3 className="text-lg font-black tracking-tight text-gold">MODIFIER CLIENT</h3>
          <button onClick={onClose} className="p-2 text-text-muted hover:text-text-primary"><X size={16} /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {[
            { label: 'Nom complet', key: 'fullName', type: 'text' },
            { label: 'Téléphone', key: 'phone', type: 'tel' },
            { label: 'N° Pièce identité', key: 'idNumber', type: 'text' },
            { label: 'IBAN / CCP', key: 'iban', type: 'text' },
            { label: 'Binance ID', key: 'binanceId', type: 'text' },
            { label: 'RedotPay ID', key: 'redotPayId', type: 'text' },
          ].map(field => (
            <div key={field.key}>
              <label className="text-[10px] text-text-muted uppercase tracking-wider block mb-1">{field.label}</label>
              <input
                type={field.type}
                value={(form as any)[field.key]}
                onChange={e => setForm(f => ({ ...f, [field.key]: e.target.value }))}
                className="w-full bg-surface-highest border-none text-text-primary px-4 h-11 text-sm outline-none focus:ring-0 focus:border-b-2 focus:border-gold-dim"
              />
            </div>
          ))}
        </div>
        <div className="p-6 border-t border-surface-highest">
          <button
            onClick={save}
            disabled={isPending}
            className="w-full px-4 py-3 bg-gold-gradient text-[#251A00] font-bold text-xs uppercase tracking-widest disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {isPending ? <><Loader2 size={14} className="animate-spin" /> Enregistrement...</> : 'Enregistrer les modifications'}
          </button>
        </div>
      </div>
    </div>
  )
}
```

6. **Modifier le bouton "Update Details":**
```tsx
<button
  onClick={() => setEditDrawer(drawer)}
  className="px-4 py-3 bg-gold-gradient text-[#251A00] font-bold text-xs uppercase tracking-widest shadow-lg"
>
  Update Details
</button>
```

---

#### TÂCHE P3-B : Fix `desktop/security/page.tsx` — Audit logs réels
**Fichier:** `frontend/src/app/desktop/security/page.tsx`
**Changements précis:**

1. **Ajouter imports:**
```typescript
import { useAuditLogs } from '@/lib/hooks'
import { Loader2 } from 'lucide-react'
```

2. **Dans `SecurityPage()`**, remplacer:
```typescript
// Supprimer: const AUDIT_LOGS = [...] (les 6 lignes mock)
// Ajouter dans le composant:
const { data: auditData, isLoading: auditLoading } = useAuditLogs(1, 10)
const auditLogs = auditData?.logs ?? []
```

3. **Dans le rendu de la table**, remplacer le `.map(AUDIT_LOGS, ...)` par:
```tsx
{auditLoading
  ? <tr><td colSpan={4} className="text-center py-8"><Loader2 className="text-gold animate-spin mx-auto" size={20} /></td></tr>
  : auditLogs.length === 0
  ? <tr><td colSpan={4} className="text-center py-8 text-text-muted text-xs">Aucun log disponible</td></tr>
  : auditLogs.map((log: any, i: number) => (
      <tr key={log.id ?? i} className="border-t border-surface-base/30">
        <td className="px-4 py-3 font-mono text-[10px] text-text-muted">
          {new Date(log.createdAt).toLocaleTimeString('fr-FR')}
        </td>
        <td className="px-4 py-3 text-xs font-mono text-text-primary">{log.action}</td>
        <td className="px-4 py-3 font-mono text-[10px] text-text-muted">{log.userId ?? '—'}</td>
        <td className="px-4 py-3">
          <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${STATUS_CFG[log.action] ?? STATUS_CFG['EVENT']}`}>
            OK
          </span>
        </td>
      </tr>
    ))
}
```

---

#### TÂCHE P3-C : Fix `desktop/settings/page.tsx` — Audit Pulse réel
**Fichier:** `frontend/src/app/desktop/settings/page.tsx`
**Changements précis:**

1. Hook `useAuditSummary()` est déjà importé dans la page.

2. **Supprimer `AUDIT_PULSE` constant** (lignes 22-26)

3. **Dans `GeneralTab` ou `SécuritéTab` où `AUDIT_PULSE` est utilisé**, remplacer par:
```typescript
const { data: auditSummaryData } = useAuditSummary()
const auditPulse = auditSummaryData?.recent?.slice(0, 3) ?? []
```

4. **Dans le JSX**, remplacer `AUDIT_PULSE.map(...)` par `auditPulse.map((item: any) => ...)` avec les vrais champs (`item.action`, `item.userId`, `item.createdAt`).

---

### PHASE 4 — Refactoring `transaction/nouveau` avec hook partagé
**Durée estimée: 30min** (après P0-A)

#### TÂCHE P4-A : Refactorer `mobile/transaction/nouveau/page.tsx`
**Fichier:** `frontend/src/app/mobile/transaction/nouveau/page.tsx`
**Changements:**

1. **Remplacer** la logique manuelle (useState amount, fullName, iban, phone, createOrder...) par `useOrderForm`:
```typescript
import { useOrderForm } from '@/lib/useOrderForm'

// Dans TransactionContent():
const wallet = walletsData?.wallets.find(w => w.type === walletType)

const form = useOrderForm({
  type: isVente ? 'VENTE' : 'ACHAT',
  walletId: wallet?.id ?? '',
  accountId: accountId || undefined,
  currency,
  rate: parseFloat(rate.toString()),
  onSuccess: (orderId, ref) => router.push(
    `/mobile/transaction/confirmation?orderId=${orderId}&ref=${ref}&amountDzd=${form.amountDzd.toFixed(2)}&currency=${currency}&type=${isVente ? 'VENTE' : 'ACHAT'}`
  ),
})
```

2. **Relier** les inputs existants (`amount`, `fullName`, `iban`/`recipientInfo`, `phone`) aux états du hook.

3. **Remplacer** le `handleSubmit` par `form.submit()`.

4. **Garder** le `isValid` check identique: `!!amount && new Decimal(amount).gt(0)` → utiliser `form.isValid`.

---

## ORDRE D'EXÉCUTION RECOMMANDÉ

```
P0-A (useOrderForm hook)           ← prérequis pour P1 et P4
P0-B (usePatchClient hook)         ← prérequis pour P3-A
    ↓
P1-A (mobile achat fix)            ← critique, exécuter en premier
P1-B (mobile vente fix)            ← critique, en parallèle de P1-A
    ↓
P2-A (operation portfolio fix)     ← important
P2-B (reseau recipients fix)       ← important
P2-C (mobile settings fix)         ← medium
    ↓
P3-A (desktop clients drawer)      ← critique desktop
P3-B (desktop security audit)      ← important desktop
P3-C (desktop settings pulse)      ← medium desktop
    ↓
P4-A (transaction/nouveau refactor) ← après P0-A, basse priorité
```

---

## VALIDATION — Checklist post-exécution

Après chaque phase, l'agent doit vérifier:

```bash
# TypeScript — zéro erreur obligatoire
cd frontend && npx tsc --noEmit

# Vérification comportementale — flux principal
# 1. Mobile: /operation → ACHAT → sélectionner BINANCE → saisir 1000 DZD → entrer nom "Test" → Créer l'ordre
#    → doit naviguer vers /mobile/transaction/[id_réel] et afficher le bon statut
# 2. Mobile: /operation → VENTE → même flow → vérifier
# 3. Desktop: /desktop/clients → ouvrir drawer → "Freeze Account" → vérifier isActive change en DB
# 4. Desktop: /desktop/clients → "Update Details" → modifier nom → Enregistrer → vérifier en DB
# 5. Desktop: /desktop/security → vérifier vrais logs depuis l'API
```

---

## CONTRAINTES DESIGN (NE PAS VIOLER)

- **TailwindCSS "Precision Noir"**: toutes les classes doivent utiliser le design system existant (`surface-lowest`, `surface-base`, `surface-low`, `gold`, `gold-dim`, `success`, `danger`, `warning`)
- **Aucun nouveau composant externe** — utiliser lucide-react uniquement pour les icônes
- **Aucune modification du backend** — toutes les APIs nécessaires existent déjà
- **TypeScript strict** — aucun `any` non justifié, aucun `@ts-ignore`
- **Pas de régression** — les pages ✅ listées en haut du doc ne doivent pas être modifiées

---

## FICHIERS RÉCAPITULATIF

| Fichier | Action | Phase |
|---|---|---|
| `src/lib/useOrderForm.ts` | CRÉER | P0-A |
| `src/lib/hooks.ts` | MODIFIER (+usePatchClient) | P0-B |
| `mobile/operation/achat/page.tsx` | MODIFIER (Step3→2, client fields) | P1-A |
| `mobile/operation/vente/page.tsx` | MODIFIER (Step3→2, client fields) | P1-B |
| `mobile/operation/page.tsx` | MODIFIER (portfolio réel) | P2-A |
| `mobile/wallets/[walletType]/reseau/page.tsx` | MODIFIER (recipients réels) | P2-B |
| `mobile/settings/page.tsx` | MODIFIER (vider mocks) | P2-C |
| `desktop/clients/page.tsx` | MODIFIER (Freeze+Edit wired) | P3-A |
| `desktop/security/page.tsx` | MODIFIER (audit logs réels) | P3-B |
| `desktop/settings/page.tsx` | MODIFIER (audit pulse réel) | P3-C |
| `mobile/transaction/nouveau/page.tsx` | REFACTOR (useOrderForm) | P4-A |

**Total: 11 fichiers modifiés, 1 fichier créé**
