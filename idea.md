# 💡 Orient Privé - Concept & Stack Technique


## 🎯 Idée du Projet

### Concept Principal

**Orient Privé** est une **marketplace e-commerce multi-vendeurs** spécialisée dans les **produits orientaux et éthiques**. La plateforme combine le modèle économique éprouvé des ventes privées (Veepee, Showroom Privé) avec un positionnement de niche unique sur le marché français.

### Proposition de Valeur

| Élément | Description |
|---------|-------------|
| **Modèle** | Marketplace curatoriale de ventes privées |
| **Positionnement** | Produits orientaux + artisanat éthique |
| **Business Model** | Intermédiaire (pas de stock, pas de logistique) |
| **Commission** | 10-20% configurable par vendeur/catégorie |
| **Différenciation** | Premier acteur spécialisé sur ce segment en France |

### Vision

> Orient Privé est une marque plateforme curatoriale qui sélectionne, valorise et commercialise, via des ventes privées, les créations de marques artisanales, éthiques et inspirées des cultures orientales. Elle ne vend pas ses propres produits, mais agit comme intermédiaire de confiance, garant de l'authenticité, de la qualité et des valeurs partagées.

---

## 👥 Utilisateurs Cibles

| Rôle | Description | Fonctionnalités |
|------|-------------|-----------------|
| **Clients** | Achètent des produits orientaux/éthiques | Panier multi-vendeurs, wishlist, avis, compte client |
| **Vendeurs** | Marques artisanales et éthiques | Dashboard vendeur, gestion produits/commandes, analytics |
| **Admin** | Équipe Orient Privé | Gestion plateforme, commissions, modération, KPIs |

---

## 🏗️ Architecture Globale

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              ARCHITECTURE AWS                                │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│     ┌─────────────┐                                                          │
│     │  Route 53   │ ─── DNS (orientprive.com)                               │
│     └──────┬──────┘                                                          │
│            │                                                                 │
│            ▼                                                                 │
│     ┌─────────────┐     ┌──────────────────────────────────────────────┐    │
│     │ CloudFront  │────▶│  OpenNext (Lambda@Edge + S3)                 │    │
│     │    (CDN)    │     │  Next.js SSR/ISR                             │    │
│     └──────┬──────┘     └──────────────────────────────────────────────┘    │
│            │                                                                 │
│            │ API calls (REST)                                                │
│            ▼                                                                 │
│     ┌─────────────┐                                                          │
│     │     ALB     │ ─── Application Load Balancer                           │
│     └──────┬──────┘                                                          │
│            │                                                                 │
│            ▼                                                                 │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                      ECS FARGATE CLUSTER                             │    │
│  │  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐      │    │
│  │  │   API Service   │  │ Checkout Service│  │  Worker Service │      │    │
│  │  │   (NestJS)      │  │   (Payments)    │  │  (BullMQ)       │      │    │
│  │  └─────────────────┘  └─────────────────┘  └─────────────────┘      │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
│                                                                              │
│  ┌───────────┐  ┌───────────┐  ┌───────────┐  ┌───────────┐                 │
│  │    RDS    │  │ElastiCache│  │    S3     │  │    SES    │                 │
│  │ PostgreSQL│  │   Redis   │  │  (Media)  │  │  (Email)  │                 │
│  └───────────┘  └───────────┘  └───────────┘  └───────────┘                 │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Structure Monorepo

```
orient-prive-sass/
├── apps/
│   ├── api/              # Backend NestJS (REST API)
│   ├── web/              # Dashboard Admin/Vendeur (Next.js)
│   ├── storefront/       # Site client e-commerce (Next.js)
│   ├── checkout/         # Flow checkout dédié (Next.js)
│   └── worker/           # Jobs asynchrones (BullMQ)
├── packages/
│   ├── config/           # Configuration centralisée
│   ├── database/         # Prisma schema & migrations
│   ├── shared/           # Utilitaires partagés
│   ├── types/            # Types TypeScript partagés
│   ├── ui/               # Composants UI réutilisables
│   ├── eslint-config/    # Configuration ESLint
│   ├── prettier-config/  # Configuration Prettier
│   ├── tsconfig/         # Configurations TypeScript
│   ├── migration/        # Scripts de migration WordPress
│   └── load-testing/     # Tests de charge
├── docs/                 # Documentation complète
├── docker/               # Dockerfiles
└── scripts/              # Scripts utilitaires
```

---

## 💻 Stack Technique Complète

### Frontend

| Composant | Technologie | Version | Usage |
|-----------|-------------|---------|-------|
| **Framework** | Next.js | 14-15 | SSR/ISR pour SEO optimal |
| **UI Library** | React | 18.3+ | Composants |
| **Language** | TypeScript | 5.3+ | Type safety |
| **Styling** | TailwindCSS | 3.4+ | Design system |
| **Components** | Radix UI + shadcn/ui | - | Composants accessibles |
| **State Management** | Zustand | 4.5+ | État client |
| **Server State** | TanStack Query | 5.28+ | Cache & data fetching |
| **Charts** | Recharts | 2.12+ | Visualisations |
| **Icons** | Lucide React | 0.344+ | Icônes |
| **Date** | date-fns | 3.3+ | Manipulation dates |
| **i18n** | next-intl | 3.9+ | Internationalisation |
| **Payments UI** | Stripe.js + React Stripe | 2.4+ | Éléments de paiement |
| **Tests E2E** | Playwright | 1.42+ | Tests end-to-end |
| **Tests Unit** | Vitest + Testing Library | 1.2+ | Tests unitaires |

### Backend

| Composant | Technologie | Version | Usage |
|-----------|-------------|---------|-------|
| **Runtime** | Node.js | 18+ | Serveur |
| **Framework** | NestJS | 10.3+ | API REST modulaire |
| **HTTP Server** | Fastify | 4.25+ | Performance |
| **ORM** | Prisma | Latest | Mapping base de données |
| **Auth** | JWT + Passport | - | Authentification |
| **Validation** | class-validator | 0.14+ | Validation DTO |
| **Queue** | BullMQ | 5.1+ | Jobs asynchrones |
| **Cache** | ioredis | 5.3+ | Client Redis |
| **Encryption** | bcrypt/bcryptjs | 5.1+ | Hash mots de passe |
| **Documentation** | Swagger | 7.1+ | API documentation |
| **Tests** | Jest + Supertest | 29+ | Tests API |

### Base de Données & Services

| Service | Technologie | Usage |
|---------|-------------|-------|
| **Database** | PostgreSQL 16 | Base principale (RDS Multi-AZ) |
| **Cache** | Redis 7 | Sessions, cache, queues (ElastiCache) |
| **Search** | Meilisearch | Recherche full-text produits |
| **Storage** | AWS S3 | Stockage médias |
| **Email** | AWS SES | Emails transactionnels |
| **Payments** | Stripe Connect | Paiements marketplace |

### Infrastructure AWS

| Service | Usage |
|---------|-------|
| **Route 53** | DNS management |
| **CloudFront** | CDN + SSL termination |
| **ECS Fargate** | Containers serverless |
| **RDS** | Base PostgreSQL Multi-AZ |
| **ElastiCache** | Redis cluster |
| **S3** | Stockage objets |
| **SQS** | Message queues (fallback) |
| **SES** | Service email |
| **Secrets Manager** | Gestion secrets |
| **CloudWatch** | Logs & monitoring |
| **WAF** | Firewall applicatif |

### Outils de Développement

| Outil | Usage |
|-------|-------|
| **pnpm** | Package manager avec workspaces |
| **Turbo** | Build system monorepo |
| **ESLint** | Linting code |
| **Prettier** | Formatage code |
| **Husky** | Git hooks |
| **Changesets** | Versioning |
| **Docker** | Containerisation |
| **GitHub Actions** | CI/CD |

---

## 🛒 Fonctionnalités Détaillées

### Marketplace Multi-Vendeurs

- ✅ Inscription et onboarding vendeurs (KYC via Stripe Connect)
- ✅ Dashboard vendeur complet (produits, commandes, statistiques, revenus)
- ✅ Système de commissions configurable (%, fixe, par catégorie)
- ✅ Pages boutique personnalisées par vendeur
- ✅ Système de reviews et ratings vendeurs
- ✅ Messagerie vendeur/client
- ✅ Système de disputes/litiges avec médiation admin

### E-commerce

- ✅ Catalogue produits (simples, variables, avec attributs)
- ✅ Panier multi-vendeurs (split automatique par vendeur)
- ✅ Checkout optimisé avec paiement fractionné
- ✅ Gestion des commandes et expéditions par vendeur
- ✅ Gestion des stocks avec alertes stock bas
- ✅ Coupons et promotions
- ✅ Wishlist / Favoris
- ✅ Avis clients sur les produits
- ✅ Calcul des frais de livraison dynamique

### Paiements (Stripe Connect - Separate Charges & Transfers)

```
┌───────────────────────────────────────────────────────────────┐
│                    STRIPE PAYMENT FLOW                         │
├───────────────────────────────────────────────────────────────┤
│                                                                │
│  1. Client paie 150€ ──────▶ PaymentIntent (platform)         │
│                                                                │
│  2. Payment succeeded ────▶ Webhook payment_intent.succeeded  │
│                                                                │
│  3. Créer Transfers automatiques:                              │
│     ┌──────────────────────────────────────────────────────┐  │
│     │ Transfer #1 → Vendor 1 (acct_xxx): 72€               │  │
│     │ Transfer #2 → Vendor 2 (acct_yyy): 40.50€            │  │
│     │ Transfer #3 → Vendor 3 (acct_zzz): 22.50€            │  │
│     │ ────────────────────────────────────────────────────  │  │
│     │ Platform keeps: 15€ (commissions)                    │  │
│     └──────────────────────────────────────────────────────┘  │
│                                                                │
└───────────────────────────────────────────────────────────────┘
```

### Administration

- ✅ Dashboard admin avec KPIs
- ✅ Gestion des vendeurs (validation, suspension)
- ✅ Configuration des commissions
- ✅ Gestion des litiges et médiation
- ✅ Modération des avis
- ✅ Pages CMS (FAQ, CGV)
- ✅ Rapports et exports

### SEO & Marketing

- ✅ SSR/ISR pour SEO optimal
- ✅ Schema.org / JSON-LD
- ✅ Sitemap XML dynamique
- ✅ Open Graph et Twitter Cards
- ✅ Multi-langue (FR, EN)

---

## 📊 Modèle de Données Principal

### Entités Clés (Prisma Schema)

| Entité | Description | Relations principales |
|--------|-------------|----------------------|
| **User** | Utilisateurs (clients, vendeurs, admins) | Vendor, Orders, Reviews, Cart |
| **Vendor** | Profil vendeur avec KYC | User, Products, SubOrders, Payouts |
| **Product** | Produits avec variantes | Vendor, Category, Images, Reviews |
| **Category** | Catégories hiérarchiques | Parent/Children, Products |
| **Order** | Commandes clients | User, Items, SubOrders, Payments |
| **SubOrder** | Sous-commande par vendeur | Order, Vendor (tracking, payout) |
| **Payment** | Transactions Stripe | Order |
| **Payout** | Versements aux vendeurs | Vendor |
| **Review** | Avis produits/vendeurs | User, Product, Vendor |
| **Coupon** | Codes promotionnels | Orders |
| **ShippingZone** | Zones de livraison | ShippingMethods |

### Enums Importants

- **UserRole** : ADMIN, VENDOR, USER, GUEST
- **VendorStatus** : PENDING, ACTIVE, SUSPENDED, REJECTED
- **OrderStatus** : PENDING → CONFIRMED → PROCESSING → SHIPPED → DELIVERED
- **PaymentStatus** : PENDING → SUCCEEDED / FAILED / REFUNDED

---

## 🔧 Services Backend (Modules NestJS)

| Module | Responsabilité |
|--------|----------------|
| `AuthModule` | JWT, refresh tokens, OAuth (Google, Facebook) |
| `UsersModule` | Gestion utilisateurs, profils, adresses |
| `VendorsModule` | Onboarding, dashboard, KYC, analytics |
| `ProductsModule` | CRUD produits, variations, stocks |
| `CategoriesModule` | Arborescence catégories |
| `OrdersModule` | Commandes, sub-orders par vendeur |
| `CartModule` | Panier multi-vendeurs |
| `CheckoutModule` | Stripe PaymentIntent, webhooks |
| `ReviewsModule` | Avis produits et vendeurs |
| `CouponsModule` | Codes promo |
| `ShippingModule` | Calcul frais de port |
| `RefundsModule` | Gestion remboursements |
| `NotificationsModule` | Notifications in-app et emails |
| `AdminModule` | Dashboard admin, modération |
| `CmsModule` | Pages statiques |

---

## 📱 Applications Frontend

### 1. Storefront (`apps/storefront`)
- **Port** : 3002
- **Framework** : Next.js 15
- **But** : Site e-commerce client
- **Features** : Catalogue, panier, checkout, compte client

### 2. Web Dashboard (`apps/web`)
- **Port** : 3000
- **Framework** : Next.js 14
- **But** : Dashboard admin et vendeur
- **Features** : Gestion produits, commandes, analytics

### 3. Checkout (`apps/checkout`)
- **But** : Flow checkout dédié optimisé conversion
- **Features** : Stripe Elements, validation adresse

### 4. API (`apps/api`)
- **Port** : 4000
- **Framework** : NestJS + Fastify
- **But** : API REST principale

### 5. Worker (`apps/worker`)
- **Framework** : NestJS + BullMQ
- **But** : Jobs asynchrones (emails, payouts, notifications)

---

## 🌍 Environnements

| Env | URL | Usage |
|-----|-----|-------|
| **Local** | localhost:3000/3002/4000 | Développement |
| **Preprod** | preprod.orientprive.com | Tests & validation |
| **Production** | orientprive.com | Live |

### Fallback Services (Dev Local)

Pour le développement local sans dépendances cloud :

| Service Cloud | Fallback Local |
|---------------|----------------|
| S3 Storage | Filesystem local |
| Stripe | Mock transactions |
| SES Email | Fichiers HTML |
| Redis Cache | Map en mémoire |
| Meilisearch | Recherche array |
| RDS PostgreSQL | SQLite |
| SQS | File-based queue |

---

## 💰 Estimation Coûts AWS (Mensuel)

| Service | Estimation |
|---------|------------|
| ECS Fargate (3 services) | ~80-150€ |
| RDS PostgreSQL (Multi-AZ) | ~50€ |
| ElastiCache Redis | ~15€ |
| S3 + CloudFront | ~30-50€ |
| SQS | ~5€ |
| SES | ~5€ |
| Route 53 | ~2€ |
| Meilisearch (ECS) | ~30€ |
| **Total** | **~220-310€/mois** |

---

## 📈 KPIs Techniques Cibles

| Métrique | Cible |
|----------|-------|
| LCP (Largest Contentful Paint) | < 1.5s |
| TTI (Time to Interactive) | < 2s |
| API Response Time (p95) | < 200ms |
| Uptime | 99.9% |

---

## 📚 Documentation Disponible

| Dossier | Contenu |
|---------|---------|
| `docs/api/` | Analyse et implémentation API |
| `docs/architecture/` | Architecture vendor dashboard |
| `docs/business/` | Business plan, étude de marché, specs |
| `docs/deployment/` | Guides AWS et Render |
| `docs/security/` | Audits sécurité, compliance |
| `docs/technical/` | Analyses techniques, Prisma |
| `docs/testing/` | Guides de tests |

---

## 🔗 Ressources

- [Stripe Connect - Marketplace](https://docs.stripe.com/connect/marketplace)
- [Next.js Documentation](https://nextjs.org/docs)
- [NestJS Documentation](https://docs.nestjs.com)
- [Prisma Documentation](https://www.prisma.io/docs)
- [Meilisearch Documentation](https://www.meilisearch.com/docs)
- [TailwindCSS Documentation](https://tailwindcss.com/docs)
- [Radix UI Documentation](https://www.radix-ui.com/docs)

---

*Ce document est généré automatiquement et synchronisé avec la documentation du projet.*