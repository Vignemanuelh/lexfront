---
version: "2.0.0"
name: "LexBénin Design System"
colors:
  primary: "#0F2942"
  canvas-light: "#F7F7F5"
  canvas-dark: "#0B0D12"
  card-light: "#FFFFFF"
  card-dark: "#0F1217"
  card-elevated-light: "#F7F7F5"
  card-elevated-dark: "#14171D"
  surface-subtle-light: "#EFECE6"
  surface-subtle-dark: "#1A202C"
  text-main-light: "#0A0D14"
  text-main-dark: "#FFFFFF"
  text-muted-light: "#525866"
  accent-primary-light: "#0F2942"
  accent-primary-dark: "#0066C5"
  accent-hover-light: "#001428"
  accent-hover-dark: "#1A75D0"
  accent-link-light: "#0052A3"
  accent-link-dark: "#60A5FA"
  accent-selection-dark: "#1B51FF"
  benin-green: "#008751"
  benin-gold: "#FCD116"
  benin-red: "#E8112D"
  verdict-allowed: "#10B981"
  verdict-risk: "#F59E0B"
  verdict-greyzone: "#6366F1"
  verdict-prohibited: "#EF4444"
typography:
  sans:
    fontFamily: "Plus Jakarta Sans"
    fontSize: "16px"
    fontWeight: "400"
    lineHeight: "1.5"
  editorial:
    fontFamily: "Plus Jakarta Sans"
    fontSize: "48px"
    fontWeight: "700"
    lineHeight: "1.08"
    letterSpacing: "-0.03em"
  mono:
    fontFamily: "JetBrains Mono"
    fontSize: "14px"
    fontWeight: "400"
    lineHeight: "1.6"
spacing:
  field-form: "48px"
  field-filter: "40px"
  field-mini: "32px"
  touch-min: "44px"
  dock-safe-bottom: "96px"
rounded:
  card: "24px"
  field: "12px"
  pill: "9999px"
---

# DESIGN.md — LexBénin Design System (Spécification Suprême)

> **Produit** : LexBénin — Assistant Numérique Citoyen de Prévention et de Vulgarisation Juridique sur le Code du Numérique de la République du Bénin.  
> **Inspiration Majeure** : [America.gov](https://america.gov/) (Sobriété éditoriale monumentale, clarté absolue, haute lisibilité, absence totale d'encombrement bureaucratique).  
> **Statut** : Document normatif et contraignant pour toute interface présente ou future du projet LexBénin.

---

## 1. Philosophie et Posture Visuelle

### Émotion & Intention Citoyenne
Lorsqu'un citoyen, un entrepreneur ou un étudiant béninois s'interroge sur la légalité d'une publication, d'un transfert d'argent, d'une photo ou d'un contrat électronique, il éprouve souvent de l'anxiété face à la complexité des textes de loi.  
L'interface de LexBénin répond par une **confiance sereine** :
- **Autorité bienveillante** : l'exactitude forensique du juriste alliée à la simplicité d'un service public numérique de classe mondiale.
- **Zéro encombrement bureaucratique** : aucun menu labyrinthique, aucune surcharge visuelle, un point focal unique invitant à l'action.
- **Sobriété républicaine** : le drapeau et les emblèmes du Bénin ne sont pas des gadgets publicitaires ou des boutons criards ; ils interviennent avec dignité sous forme de micro-accents et de sceaux de certification.

---

## 2. Contrat des Couleurs (Tokens Officiels)

Le système de couleurs repose sur une discipline stricte entre les modes clair et sombre, calibrée pour un contraste maximal (WCAG AA/AAA) et le respect de l'ambiance nocturne feutrée d'America.gov.

### A. Toile & Surfaces Fondatrices

| Token | Mode Clair | Mode Sombre (America.gov) | Rôle & Usage |
|---|---|---|---|
| `--canvas-bg` | `#F7F7F5` | `#0B0D12` | Fond principal de page (albâtre chaud le jour, noir abyssal teinté la nuit). |
| `--card-bg` | `#FFFFFF` | `#0F1217` | Surface des cartes de contenu, dossiers de réponse et formulaires. |
| `--card-elevated` | `#F7F7F5` | `#14171D` | Cartes en retrait, encadrés de citations de loi et blocs métriques. |
| `--surface-subtle`| `#EFECE6` | `#1A202C` | Badges neutres, séparateurs et fonds de survol discrets. |
| `--border-subtle` | `#E5E7EB` | `rgba(255, 255, 255, 0.12)` | Délimitation fine (1px) garantissant la netteté des cartes. |
| `--border-focus`  | `#0F2942` | `rgba(255, 255, 255, 0.35)` | Anneau de focus accessible et contour des champs actifs. |

### B. Typographie & Contrastes Textuels

| Token | Mode Clair | Mode Sombre | Rôle & Usage |
|---|---|---|---|
| `--text-main` | `#0A0D14` | `#FFFFFF` | Titres monumentaux, textes de verdict et libellés majeurs. |
| `--text-muted`| `#525866` | `rgba(255, 255, 255, 0.72)` | Sous-titres explicatifs, explications vulgarisées, légendes. |
| `--text-subtle`| `#667085` | `rgba(255, 255, 255, 0.52)` | Métadonnées de dates, mentions légales secondaires, placeholders. |

### C. Accents Interactifs d'Action

| Token | Mode Clair | Mode Sombre | Rôle & Usage |
|---|---|---|---|
| `--accent-primary` | `#0F2942` (Bleu Nuit Civique) | `#0066C5` (Bleu Électrique) | Boutons d'envoi principaux, validation et actions décisives. |
| `--accent-hover`   | `#001428` | `#1A75D0` | État au survol des boutons primaires. |
| `--accent-link`    | `#0052A3` | `#60A5FA` | Liens et micro-accents textuels (contraste >= 7:1). |
| `--accent-selection` | `#0F2942` | `#1B51FF` | Couleur de sélection du texte au surlignage. |

### D. Micro-Accents Républicains (Drapeau du Bénin)
> **Règle absolue** : Les trois couleurs nationales ne doivent **JAMAIS** être utilisées comme couleurs de fond de boutons interactifs. Elles sont réservées aux indicateurs d'officialité et au composant `<BeninFlag />`.

* **Vert Émeraude Bénin** : `#008751`
* **Jaune Savane Bénin** : `#FCD116`
* **Rouge Terre Bénin** : `#E8112D`

### E. Système Sémantique des Qualifications Juridiques (RG-JUR4)

Chaque réponse ou analyse juridique porte un statut qualifié sans équivoque (4 teintes distinctes) :

| Statut Juridique | Fond Clair / Sombre | Bordure | Texte | Pastille Dot |
|---|---|---|---|---|
| **Autorisé** | `#ECFDF5` / `rgba(6, 95, 70, 0.25)` | `#A7F3D0` / `rgba(52, 211, 153, 0.3)` | `#065F46` / `#6EE7B7` | `#10B981` |
| **À risque** | `#FFFBEB` / `rgba(146, 64, 14, 0.25)` | `#FDE68A` / `rgba(251, 191, 36, 0.3)` | `#92400E` / `#FCD34D` | `#F59E0B` |
| **Zone grise** | `#EEF2FF` / `rgba(49, 46, 129, 0.25)` | `#C7D2FE` / `rgba(129, 140, 248, 0.3)` | `#3730A3` / `#A5B4FC` | `#6366F1` |
| **Interdit** | `#FEF2F2` / `rgba(153, 27, 27, 0.25)` | `#FECACA` / `rgba(248, 113, 113, 0.3)` | `#991B1B` / `#FCA5A5` | `#EF4444` |

---

## 3. Typographie

L'architecture typographique repose sur un dialogue épuré entre deux polices complémentaires chargées via `next/font/google` :

```
Plus Jakarta Sans (Titres Display & UI Moderne)  <--->  JetBrains Mono (Loi Exacte)
```

1. **`Plus Jakarta Sans` (`font-editorial` pour les titres & `font-sans` pour le corps)** :
   - Usage Titres (`font-editorial`) : Titre d'accueil (`Bonjour, Bénin.`), grand mot-symbole `LexBénin`, entêtes de pages secondaires (`PageHeader`) et sections éditoriales. Graisses 600–700, tracking serré (`-0.025em` à `-0.04em`), interlignage court (`1.05` à `1.22`).
   - Usage Corps & UI (`font-sans`) : Corps de texte de vulgarisation, champs de saisie, boutons, liens de navigation, menus et alertes.
2. **`JetBrains Mono` (`font-mono`)** :
   - Usage : Extraits et références d'articles (`Article 550 | Loi n° 2017-20`), codes de dossier, badges de registre et compteurs (`tabular-nums`).

---

## 4. Règles Spatiales, Grille, Champs & Z-Index

### Conteneur Principal Citoyen
- Toute interface d'interaction citoyenne est centrée et contenue dans **`max-w-4xl` (ou `max-w-5xl` / `max-w-6xl` pour le portail partenaire)** avec `px-4 sm:px-6`.
- Hauteurs normalisées des champs : **48 px (`h-12`)** en formulaire, **40 px (`h-10`)** en filtre, **32 px (`h-8`)** en micro-select de pagination.
- Cibles tactiles minimales : **`44×44 px` (`min-w-11 min-h-11`)**.

### Échelle Z-Index & Top Layer
- Header sticky : `z-30`
- Dock flottant / Navigation mobile basse : `z-40`
- Dropdowns téléportés de page : `z-60`
- Tiroir & Modales bloquantes : **Top Layer natif `<dialog>.showModal()`** / `z-[100]`
- Selects internes aux modales & Toasts : **Top Layer `popover="manual"`** / `z-[110]`

### Règle d'Or du Dock Flottant Inférieur (~55px)
- Tout pied de page (`Footer`) ou fond de page interactive comporte **`pb-24 sm:pb-28`** (et `pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-28` pour la barre mobile partenaire).

---

## 5. Primitives d'Interface UI Obligatoires (`src/components/ui/`)

1. **`CivicCard`** : `variant="surface" | "elevated" | "inverted"`, `padding="none" | "sm" | "md"`, fusionné via `cn()` (`twMerge`).
2. **`PillButton`** : `variant="primary" | "secondary" | "ghost" | "danger"`, largeur figée `inline-grid` en état `loading`.
3. **`CivicInput` / `CivicTextarea` / `PasswordInput`** : hauteurs `48px` / `40px`, labels visibles, `preventAutofill` sur mots de passe sensibles.
4. **`CivicSelect`** : select custom téléporté (`createPortal`), `flipUp` viewport-aware, recherche `NFD` dès `> 7` options, option « Autre » en dernier, bottom-sheet mobile.
5. **`CivicNumberStepper`** : `.no-spinner` + boutons `−` / `+` bornés `[min, max]`.
6. **`ConfirmDialog`** : `<dialog>` modal natif obligatoire avant toute action destructive ou critique.
7. **`ToastProvider`** : pile de notifications flottantes `z-[110]` + conservation des alertes inline persistantes.
8. **`PaginationBar` & `StatCard` & `LegalDisclaimerBanner`** : pagination complète, KPIs compacts `tabular-nums`, avertissement légal permanent (`RG-JUR6`).
9. **`VerdictBadge` & `LawArticleBox` & `PageHeader` & `PageContainer`**.

---

## 6. Composants Signatures du Système

1. **Header Minimaliste Républicain** (`z-30`) : `<LexBeninLogo />` + `<BeninFlag />`, `ThemeToggle`, accès partenaire/compte et bouton pilule `Menu`.
2. **Menu Tiroir Top Layer (`MenuDrawer`)** : `<dialog>` modal natif, focus trap, scroll interne `overflow-y-auto`, synchro thème et état connecté.
3. **Dock Flottant Inférieur (`StickyBottomSearch`) & Barre Chat (`ChatInputBar`)** : partagent le composant unique `<MultimodalPromptBar />`.
4. **Pied de Page Monumental (`Footer`)** : liens vérifiés sans ancre morte, mot-symbole décoratif `<p aria-hidden="true">`.

---

## 7. Règles Non-Négociables pour Tout Nouveau Développement

| Règle | Intitulé | Prescription stricte |
|---|---|---|
| **RG-DESIGN1** | **Zéro carte blanche en mode sombre** | Toujours utiliser `<CivicCard>` (`surface`, `elevated` ou `inverted`). |
| **RG-DESIGN2** | **Typographie de caste** | Titres en `font-editorial`, extraits et références de loi en `font-mono`, UI en `font-sans`, compteurs en `tabular-nums`. |
| **RG-DESIGN3** | **Enveloppe standardisée** | Toute page citoyenne utilise `<PageContainer>` + `<PageHeader>`. |
| **RG-DESIGN4** | **Usage obligatoire des primitives** | Utiliser `<PillButton>`, `<VerdictBadge>`, `<CivicSelect>`, `<CivicInput>`, `<ConfirmDialog>`. |
| **RG-DESIGN5** | **Respect de l'intervalle dock (~55px)** | `pb-24 sm:pb-28` sur bas de pages / `Footer`. |
| **RG-DESIGN6** | **Drapeau officiel unique** | Utiliser exclusivement `<BeninFlag />`. Zéro emoji drapeau ou SVG externe. |
| **RG-DESIGN7** | **Avertissement légal permanent** | `<LegalDisclaimerBanner />` visible sur `/chat` et `/escalade`. |
