# AGENT 4 — Phase 2c : Pages Desktop Manquantes (Formulaires Achat/Vente) PIXEL-PERFECT

## Contexte
Projet : Aurum Terminal
Repo : `C:\Users\PC\Documents\aurum-terminal`
Stack : Next.js 15 App Router + TypeScript + TailwindCSS "Precision Noir" + Zustand + TanStack Query

## Règle ABSOLUE
Reproduire les designs Stitch EXACTEMENT. Chaque page doit correspondre pixel-perfect au screenshot et au code HTML de référence.

**Références Stitch :** `C:\Users\PC\Downloads\stitch_plan_de_projet_r_criture_exchange_pos (1)\stitch_plan_de_projet_r_criture_exchange_pos\`

## Design System "Precision Noir" — Couleurs clés
```
surface: #0B0E11
surface-container: #1D2023
surface-container-high: #23282C
surface-container-highest: #323538
primary (gold): #F0B90B
on-surface: #EAECEF
on-surface-variant: #9CA3AF
success: #3FE397
danger: #FFABAE
```
Font : Inter (texte), JetBrains Mono (montants, IDs)

## Tâche 1 : Page de sélection d'opération (déjà partiellement faite)

**Fichier :** `frontend/src/app/desktop/orders/nouveau/page.tsx`

Lire le fichier. S'il ne contient pas les deux cartes ACHAT / VENTE avec navigation vers les routes suivantes, l'implémenter d'après le screenshot :
`achat_esp_ce_desktop/screenshot.png` et `s_lection_achat_vente/screenshot.png`

Navigation :
- Clic ACHAT → `/desktop/orders/nouveau/achat`
- Clic VENTE → `/desktop/orders/nouveau/vente`

## Tâche 2 : Page sélection wallet pour ACHAT

**Fichier à créer :** `frontend/src/app/desktop/orders/nouveau/achat/page.tsx`

**Référence :** Lire `C:\Users\PC\Downloads\...\achat_esp_ce_desktop\code.html` ET `screenshot.png`

Reproduire EXACTEMENT le design HTML en Next.js/TSX. La page doit :
- Afficher la liste des wallets disponibles (depuis `useWallets()` — filtrer sur type ESPECE_USD, ESPECE_EUR, ESPECE_CAD)
- Chaque carte wallet : nom, devise, solde disponible (depuis l'API)
- Clic sur un wallet → naviguer vers `/desktop/orders/nouveau/achat/[walletId]`
- Breadcrumb en haut : "Nouvel ordre > Achat"
- Bouton retour vers `/desktop/orders/nouveau`

## Tâche 3 : Formulaire ACHAT

**Fichier à créer :** `frontend/src/app/desktop/orders/nouveau/achat/[walletId]/page.tsx`

**Référence :** Lire le code HTML de `achat_esp_ce_desktop/code.html` ET `transaction_esp_ce_saisie_montant/code.html`

Reproduire EXACTEMENT le layout. Fonctionnalités à implémenter :

```typescript
// State
const [amountNative, setAmountNative] = useState('')
const [clientName, setClientName] = useState('')
const [clientPhone, setClientPhone] = useState('')

// Data
const { data: walletsData } = useWallets()
const wallet = walletsData?.wallets.find(w => w.id === walletId)
const { data: ratesData } = useRates()
const rate = ratesData?.rates.find(r => r.currency === wallet?.currency)
const { data: clientsData } = useClients(debouncedClientSearch)
const createOrder = useCreateOrder()

// Calcul temps réel
const amountDzd = amountNative && rate
  ? new Decimal(amountNative).times(new Decimal(rate.buyRate)).toFormat(2)
  : '0.00'

// Validation
const isValid = amountNative && parseFloat(amountNative) > 0 && clientName.trim().length > 0

// Submit
const handleSubmit = async () => {
  const result = await createOrder.mutateAsync({
    type: 'ACHAT',
    walletId,
    amountNative: parseFloat(amountNative),
    rateApplied: parseFloat(rate!.buyRate),
    client: { fullName: clientName, phone: clientPhone || undefined }
  })
  router.push(`/desktop/orders/${result.order.id}/suivi`)
}
```

**Éléments UI à respecter (depuis le code HTML Stitch) :**
- Input montant en police JetBrains Mono, grand format
- Affichage taux du jour en temps réel
- Conversion DZD mise à jour à chaque frappe
- Autocomplete client (si clientsData disponible)
- Bouton Confirmer désactivé si form invalide
- État loading pendant la mutation

## Tâche 4 : Page sélection wallet pour VENTE

**Fichier à créer :** `frontend/src/app/desktop/orders/nouveau/vente/page.tsx`

Identique à la page achat (Tâche 2), mais :
- Titre "Vente"
- Navigation vers `/desktop/orders/nouveau/vente/[walletId]`
- Inclure wallets digitaux aussi : EUR_VIREMENT, REDOTPAY, BINANCE

## Tâche 5 : Formulaire VENTE

**Fichier à créer :** `frontend/src/app/desktop/orders/nouveau/vente/[walletId]/page.tsx`

**Référence :** Lire `vente_de_devise_digitale_1/code.html`, `vente_de_devise_digitale_2/code.html`, `formulaire_vente_mobile/code.html`

Fonctionnalités supplémentaires vs ACHAT :
```typescript
const [recipientAddress, setRecipientAddress] = useState('') // IBAN ou adresse wallet
const [network, setNetwork] = useState<'INTERNAL' | 'BEP20' | 'TRC20'>('INTERNAL')

// Submit inclut les champs réseau
const handleSubmit = async () => {
  await createOrder.mutateAsync({
    type: 'VENTE',
    walletId,
    amountNative: parseFloat(amountNative),
    rateApplied: parseFloat(rate!.sellRate), // sellRate pour la vente
    client: {
      fullName: clientName,
      phone: clientPhone || undefined,
      recipientInfo: recipientAddress || undefined
    }
  })
}
```

**Éléments supplémentaires dans l'UI :**
- Sélecteur réseau (INTERNAL / BEP20 / TRC20) — reproduire exactement depuis `s_lection_r_seau_mobile/code.html`
- Champ adresse de réception (IBAN pour EUR, adresse wallet pour crypto)
- Utiliser `sellRate` (pas `buyRate`) pour la vente

## Tâche 6 : Page de suivi d'ordre

**Fichier à créer :** `frontend/src/app/desktop/orders/[id]/suivi/page.tsx`

**Référence :** Lire `d_tails_de_la_transaction_modal/code.html` ET `d_tail_transaction_mobile/code.html`

```typescript
const { data } = useOrder(id)
const updateStatus = useUpdateOrderStatus()
const assignOrder = useAssignOrder()
const { user } = useAuthStore()

// Timeline de statuts avec couleurs correctes depuis le design
// Boutons contextuels selon rôle et statut :
// PENDING + (ADMIN ou TRAITEUR) → bouton "Prendre en charge"
// ASSIGNED + assignedTo.id === user.id → bouton "Marquer en traitement"
// PROCESSING → bouton "Valider" + bouton "Rejeter"
```

## Tâche 7 : Page de confirmation

**Fichier à créer :** `frontend/src/app/desktop/orders/nouveau/confirmation/page.tsx`

**Référence :** `page_de_remerciement_confirmation/code.html`

Page affichée après création d'un ordre avec succès :
- Numéro de référence de l'ordre
- Résumé de la transaction
- Bouton "Nouvel ordre" → `/desktop/orders/nouveau`
- Bouton "Voir l'ordre" → `/desktop/orders/[id]/suivi`

## Notes importantes
- Tous les montants : Decimal.js, police JetBrains Mono
- Tous les états loading : utiliser `isLoading` des hooks TanStack Query
- Erreurs : afficher message d'erreur discret sans casser le layout
- Navigation : `useRouter()` de `next/navigation`
- Params : `useParams()` de `next/navigation` pour récupérer `walletId` et `id`
