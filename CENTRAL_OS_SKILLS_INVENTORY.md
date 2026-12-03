# CENTRAL OS · Inventario de las 205 skills

> **Estado: auditoría (fase 1).** Ningún archivo de skill se ha instalado ni creado todavía. La columna «Estado previsto» es el plan; se cambiará por el estado real al terminar cada fase.

Fecha de la comprobación: 1 de diciembre de 2026.

## Cómo se comprobó cada nombre

Se buscó el nombre exacto, uno por uno, en:

1. Lo ya instalado en este PC: skills integradas de Claude Code, plugins `anthropic-skills`, `marketing`, `frontend-design`, `ui-design-review`, `claude-site-audit`, `humanizer`, `hostinger`, `ecc` (instalado pero desactivado) y las skills/agentes de `WEBS DE TRABAJO/.claude`.
2. `anthropics/skills` (oficial de Anthropic).
3. `anthropics/claude-plugins-official` (plugins y plugins externos).
4. `anthropics/knowledge-work-plugins` (finance, sales, data, engineering, productivity, small-business, marketing, customer-support, operations).
5. `obra/superpowers`.

**Límite:** no se ha buscado cada nombre en todo GitHub. Es probable que existan repositorios de terceros con algunos de estos nombres (por ejemplo `seo-*`), pero sin procedencia verificada no se instalan. «Sin nombre exacto» significa «no existe en esas fuentes», no «no existe en ningún sitio».

## Resumen

| Estado previsto | Entradas |
|---|---|
| Ya instalada | 5 |
| Instalar (oficial, revisada) | 3 |
| Adaptar de oficial | 2 |
| Crear (propia) | 35 |
| Cubierta por otra implementación | 152 |
| Duplicada (nombre repetido en la lista) | 8 |
| **Total** | **205** |

Las 205 capacidades se cubren con **49 implementaciones**:

- **Ya instaladas (9):** `code-review`, `dataviz`, `document-skills`, `frontend-design`, `marketing:campaign-plan`, `marketing:performance-report`, `security-review`, `simplify`, `skill-creator`.
- **Instalar de fuentes oficiales (3):** `mcp-builder`, `test-driven-development`, `webapp-testing`.
- **Adaptar de oficiales (2):** `debugging`, `statistical-analysis`.
- **Crear como propias (35):** `advertising-strategy`, `agent-design`, `angular-development`, `bank-reconciliation`, `bank-statement-parsing`, `business-strategy`, `central-os-agent-quality-control`, `central-os-audit-trail`, `central-os-business-intelligence`, `central-os-data-contracts`, `central-os-error-recovery`, `central-os-memory-management`, `central-os-notification-management`, `central-os-orchestration`, `central-os-permission-management`, `central-os-proposal-engine`, `central-os-report-generation`, `central-os-task-scheduling`, `central-os-token-optimization`, `competitor-research`, `conversion-rate-optimization`, `customer-communication`, `daily-planning`, `financial-analysis`, `github-actions`, `lead-management`, `local-seo-google-maps`, `monthly-financial-close`, `progressive-web-app`, `search-console-analysis`, `security-audit`, `seo-keyword-research`, `seo-technical-audit`, `supabase-engineering`, `system-architecture`.

Agentes: DIR = Directora · AGE = Agenda · FIN = Finanzas · SOL = Solicitudes y clientes · SEO = SEO y webs · COM = Competencia · ANU = Anuncios · DES = Desarrollo · EST = Estrategia e ingresos · BAN = Extractos y banco.

## A. Skills generales (1–12)

| # | Skill | Comprobación | Estado previsto | Implementación | Ubicación | Agentes |
|---|---|---|---|---|---|---|
| 1 | `skill-creator` | Existe: anthropics/skills (oficial). | Ya instalada | `skill-creator` | Plugin anthropic-skills (skill-creator) | DES |
| 2 | `frontend-design` | Existe: anthropics/skills y claude-plugins-official. | Ya instalada | `frontend-design` | Plugin frontend-design | DES |
| 3 | `webapp-testing` | Existe: anthropics/skills (oficial). | Instalar (oficial, revisada) | `webapp-testing` | central-os/.claude/skills/webapp-testing/ (de anthropics/skills) | DES |
| 4 | `mcp-builder` | Existe: anthropics/skills (oficial). | Instalar (oficial, revisada) | `mcp-builder` | central-os/.claude/skills/mcp-builder/ (de anthropics/skills) | DES |
| 5 | `document-skills` | Existe: plugin «document-skills» de anthropics/skills (pdf, xlsx, docx, pptx). | Ya instalada | `document-skills` | Plugin anthropic-skills: pdf, xlsx, docx, pptx | BAN, FIN, DIR |
| 6 | `code-review` | Existe: comando integrado y plugin oficial code-review. | Ya instalada | `code-review` | Comando integrado /code-review | DES |
| 7 | `system-architecture` | Sin nombre exacto. Parecidas: engineering:architecture y engineering:system-design (oficiales). | Crear (propia) | `system-architecture` | central-os/.claude/skills/system-architecture/ | DES |
| 8 | `debugging` | Sin nombre exacto. Parecidas: superpowers:systematic-debugging, engineering:debug. | Adaptar de oficial | `debugging` | central-os/.claude/skills/debugging/ (base: superpowers systematic-debugging) | DES |
| 9 | `code-refactoring` | Sin nombre exacto. Parecidas: /simplify (instalado) y code-simplifier (oficial). | Cubierta por `simplify` | `simplify` | Comando integrado /simplify | DES |
| 10 | `test-driven-development` | Existe: obra/superpowers (MIT). | Instalar (oficial, revisada) | `test-driven-development` | central-os/.claude/skills/test-driven-development/ (de obra/superpowers) | DES |
| 11 | `github-workflows` | Sin nombre exacto. Parecidas: commit-commands (oficial), superpowers:finishing-a-development-branch. | Cubierta por `github-actions` | `github-actions` | central-os/.claude/skills/github-actions/ | DES |
| 12 | `security-review` | Existe: comando integrado de Claude Code. | Ya instalada | `security-review` | Comando integrado /security-review | DES |

## B. Skills propias de CENTRAL OS (13–27)

| # | Skill | Comprobación | Estado previsto | Implementación | Ubicación | Agentes |
|---|---|---|---|---|---|---|
| 13 | `central-os-orchestration` | Propia de CENTRAL OS: no existe públicamente. | Crear (propia) | `central-os-orchestration` | central-os/.claude/skills/central-os-orchestration/ | DIR |
| 14 | `central-os-business-intelligence` | Propia de CENTRAL OS: no existe públicamente. | Crear (propia) | `central-os-business-intelligence` | central-os/.claude/skills/central-os-business-intelligence/ | DIR, EST |
| 15 | `central-os-proposal-engine` | Propia de CENTRAL OS: no existe públicamente. | Crear (propia) | `central-os-proposal-engine` | central-os/.claude/skills/central-os-proposal-engine/ | Todos |
| 16 | `central-os-data-contracts` | Propia de CENTRAL OS: no existe públicamente. | Crear (propia) | `central-os-data-contracts` | central-os/.claude/skills/central-os-data-contracts/ | Todos |
| 17 | `central-os-agent-quality-control` | Propia de CENTRAL OS: no existe públicamente. | Crear (propia) | `central-os-agent-quality-control` | central-os/.claude/skills/central-os-agent-quality-control/ | DIR |
| 18 | `central-os-memory-management` | Propia. Parecida: productivity:memory-management (oficial, genérica). | Crear (propia) | `central-os-memory-management` | central-os/.claude/skills/central-os-memory-management/ | DIR, Todos (lectura) |
| 19 | `central-os-token-optimization` | Propia de CENTRAL OS: no existe públicamente. | Crear (propia) | `central-os-token-optimization` | central-os/.claude/skills/central-os-token-optimization/ | Todos |
| 20 | `central-os-permission-management` | Propia de CENTRAL OS: no existe públicamente. | Crear (propia) | `central-os-permission-management` | central-os/.claude/skills/central-os-permission-management/ | Todos |
| 21 | `central-os-notification-management` | Propia de CENTRAL OS: no existe públicamente. | Crear (propia) | `central-os-notification-management` | central-os/.claude/skills/central-os-notification-management/ | DIR, AGE, FIN, SOL |
| 22 | `central-os-approval-workflow` | Propia de CENTRAL OS: no existe públicamente. | Cubierta por `central-os-proposal-engine` | `central-os-proposal-engine` | central-os/.claude/skills/central-os-proposal-engine/ | Todos |
| 23 | `central-os-audit-trail` | Propia de CENTRAL OS: no existe públicamente. | Crear (propia) | `central-os-audit-trail` | central-os/.claude/skills/central-os-audit-trail/ | Todos |
| 24 | `central-os-error-recovery` | Propia de CENTRAL OS: no existe públicamente. | Crear (propia) | `central-os-error-recovery` | central-os/.claude/skills/central-os-error-recovery/ | Todos |
| 25 | `central-os-task-scheduling` | Propia de CENTRAL OS: no existe públicamente. | Crear (propia) | `central-os-task-scheduling` | central-os/.claude/skills/central-os-task-scheduling/ | DIR, DES |
| 26 | `central-os-agent-coordination` | Propia de CENTRAL OS: no existe públicamente. | Cubierta por `central-os-orchestration` | `central-os-orchestration` | central-os/.claude/skills/central-os-orchestration/ | DIR |
| 27 | `central-os-report-generation` | Propia de CENTRAL OS: no existe públicamente. | Crear (propia) | `central-os-report-generation` | central-os/.claude/skills/central-os-report-generation/ | DIR, FIN, SEO, ANU, EST |

## C. Desarrollo y arquitectura (28–54)

| # | Skill | Comprobación | Estado previsto | Implementación | Ubicación | Agentes |
|---|---|---|---|---|---|---|
| 28 | `system-architecture` | Sin nombre exacto. Parecidas: engineering:architecture y engineering:system-design (oficiales). | Duplicada de #7 | `system-architecture` | central-os/.claude/skills/system-architecture/ | DES |
| 29 | `frontend-design` | Existe: anthropics/skills y claude-plugins-official. | Duplicada de #2 | `frontend-design` | Plugin frontend-design | DES |
| 30 | `backend-engineering` | Sin nombre exacto. Parecida: ecc:backend-patterns (terceros, desactivado). | Cubierta por `supabase-engineering` | `supabase-engineering` | central-os/.claude/skills/supabase-engineering/ | DES |
| 31 | `typescript-expert` | Sin nombre exacto como skill; typescript-lsp oficial es un servidor de lenguaje, no una skill. | Cubierta por `angular-development` | `angular-development` | WEBS DE TRABAJO/.claude/skills/angular-development/ | DES |
| 32 | `javascript-engineering` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `progressive-web-app` | `progressive-web-app` | central-os/.claude/skills/progressive-web-app/ | DES |
| 33 | `angular-development` | Sin nombre exacto en las fuentes revisadas. | Crear (propia) | `angular-development` | WEBS DE TRABAJO/.claude/skills/angular-development/ | DES |
| 34 | `responsive-design` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `progressive-web-app` | `progressive-web-app` | central-os/.claude/skills/progressive-web-app/ | DES |
| 35 | `progressive-web-app` | Sin nombre exacto en las fuentes revisadas. | Crear (propia) | `progressive-web-app` | central-os/.claude/skills/progressive-web-app/ | DES |
| 36 | `supabase-engineering` | Sin nombre exacto en las fuentes revisadas. | Crear (propia) | `supabase-engineering` | central-os/.claude/skills/supabase-engineering/ | DES |
| 37 | `postgresql-optimization` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `supabase-engineering` | `supabase-engineering` | central-os/.claude/skills/supabase-engineering/ | DES |
| 38 | `database-schema-design` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `supabase-engineering` | `supabase-engineering` | central-os/.claude/skills/supabase-engineering/ | DES |
| 39 | `database-migrations` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `supabase-engineering` | `supabase-engineering` | central-os/.claude/skills/supabase-engineering/ | DES |
| 40 | `supabase-rls-audit` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `supabase-engineering` | `supabase-engineering` | central-os/.claude/skills/supabase-engineering/ | DES |
| 41 | `edge-functions` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `supabase-engineering` | `supabase-engineering` | central-os/.claude/skills/supabase-engineering/ | DES |
| 42 | `api-design` | Existe en ecc (affaan-m/everything-claude-code, terceros; instalado y desactivado). No en fuentes oficiales. | Cubierta por `supabase-engineering` | `supabase-engineering` | central-os/.claude/skills/supabase-engineering/ | DES |
| 43 | `api-integration` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `supabase-engineering` | `supabase-engineering` | central-os/.claude/skills/supabase-engineering/ | DES |
| 44 | `performance-optimization` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `progressive-web-app` | `progressive-web-app` | central-os/.claude/skills/progressive-web-app/ | DES |
| 45 | `webapp-testing` | Existe: anthropics/skills (oficial). | Duplicada de #3 | `webapp-testing` | central-os/.claude/skills/webapp-testing/ (de anthropics/skills) | DES |
| 46 | `automated-testing` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `webapp-testing` | `webapp-testing` | central-os/.claude/skills/webapp-testing/ (de anthropics/skills) | DES |
| 47 | `test-driven-development` | Existe: obra/superpowers (MIT). | Duplicada de #10 | `test-driven-development` | central-os/.claude/skills/test-driven-development/ (de obra/superpowers) | DES |
| 48 | `debugging` | Sin nombre exacto. Parecidas: superpowers:systematic-debugging, engineering:debug. | Duplicada de #8 | `debugging` | central-os/.claude/skills/debugging/ (base: superpowers systematic-debugging) | DES |
| 49 | `code-review` | Existe: comando integrado y plugin oficial code-review. | Duplicada de #6 | `code-review` | Comando integrado /code-review | DES |
| 50 | `code-refactoring` | Sin nombre exacto. Parecidas: /simplify (instalado) y code-simplifier (oficial). | Duplicada de #9 | `simplify` | Comando integrado /simplify | DES |
| 51 | `github-release-management` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `github-actions` | `github-actions` | central-os/.claude/skills/github-actions/ | DES |
| 52 | `github-actions` | Sin nombre exacto en las fuentes revisadas. | Crear (propia) | `github-actions` | central-os/.claude/skills/github-actions/ | DES |
| 53 | `deployment-validation` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `github-actions` | `github-actions` | central-os/.claude/skills/github-actions/ | DES |
| 54 | `rollback-management` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `central-os-error-recovery` | `central-os-error-recovery` | central-os/.claude/skills/central-os-error-recovery/ | Todos |

## D. SEO y posicionamiento web (55–72)

| # | Skill | Comprobación | Estado previsto | Implementación | Ubicación | Agentes |
|---|---|---|---|---|---|---|
| 55 | `seo-technical-audit` | Sin nombre exacto. Parecidas instaladas: marketing:seo-audit, claude-site-audit. | Crear (propia) | `seo-technical-audit` | WEBS DE TRABAJO/.claude/skills/seo-technical-audit/ | SEO, DES |
| 56 | `seo-keyword-research` | Sin nombre exacto en las fuentes revisadas. | Crear (propia) | `seo-keyword-research` | WEBS DE TRABAJO/.claude/skills/seo-keyword-research/ | SEO, COM |
| 57 | `seo-content-strategy` | Sin nombre exacto. Parecidas: small-business:content-strategy, marketing:content-creation (instalada). | Cubierta por `seo-keyword-research` | `seo-keyword-research` | WEBS DE TRABAJO/.claude/skills/seo-keyword-research/ | SEO, COM |
| 58 | `seo-on-page` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `seo-technical-audit` | `seo-technical-audit` | WEBS DE TRABAJO/.claude/skills/seo-technical-audit/ | SEO, DES |
| 59 | `seo-off-page` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `local-seo-google-maps` | `local-seo-google-maps` | WEBS DE TRABAJO/.claude/skills/local-seo-google-maps/ | SEO, COM |
| 60 | `seo-internal-linking` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `seo-technical-audit` | `seo-technical-audit` | WEBS DE TRABAJO/.claude/skills/seo-technical-audit/ | SEO, DES |
| 61 | `seo-schema-markup` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `seo-technical-audit` | `seo-technical-audit` | WEBS DE TRABAJO/.claude/skills/seo-technical-audit/ | SEO, DES |
| 62 | `seo-indexation` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `seo-technical-audit` | `seo-technical-audit` | WEBS DE TRABAJO/.claude/skills/seo-technical-audit/ | SEO, DES |
| 63 | `seo-core-web-vitals` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `seo-technical-audit` | `seo-technical-audit` | WEBS DE TRABAJO/.claude/skills/seo-technical-audit/ | SEO, DES |
| 64 | `seo-local-business` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `local-seo-google-maps` | `local-seo-google-maps` | WEBS DE TRABAJO/.claude/skills/local-seo-google-maps/ | SEO, COM |
| 65 | `local-seo-google-maps` | Sin nombre exacto en las fuentes revisadas. | Crear (propia) | `local-seo-google-maps` | WEBS DE TRABAJO/.claude/skills/local-seo-google-maps/ | SEO, COM |
| 66 | `seo-competitor-analysis` | Sin nombre exacto. Parecida instalada: marketing:competitive-brief. | Cubierta por `competitor-research` | `competitor-research` | WEBS DE TRABAJO/.claude/skills/competitor-research/ | COM, EST |
| 67 | `search-console-analysis` | Sin nombre exacto en las fuentes revisadas. | Crear (propia) | `search-console-analysis` | WEBS DE TRABAJO/.claude/skills/search-console-analysis/ | SEO, ANU |
| 68 | `google-analytics-analysis` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `search-console-analysis` | `search-console-analysis` | WEBS DE TRABAJO/.claude/skills/search-console-analysis/ | SEO, ANU |
| 69 | `analytics-posthog` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `search-console-analysis` | `search-console-analysis` | WEBS DE TRABAJO/.claude/skills/search-console-analysis/ | SEO, ANU |
| 70 | `seo-ranking-monitoring` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `search-console-analysis` | `search-console-analysis` | WEBS DE TRABAJO/.claude/skills/search-console-analysis/ | SEO, ANU |
| 71 | `seo-content-optimization` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `seo-keyword-research` | `seo-keyword-research` | WEBS DE TRABAJO/.claude/skills/seo-keyword-research/ | SEO, COM |
| 72 | `seo-conversion-analysis` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `conversion-rate-optimization` | `conversion-rate-optimization` | WEBS DE TRABAJO/.claude/skills/conversion-rate-optimization/ | ANU, SEO, SOL |

## E. Competencia y mercado (73–82)

| # | Skill | Comprobación | Estado previsto | Implementación | Ubicación | Agentes |
|---|---|---|---|---|---|---|
| 73 | `competitor-research` | Sin nombre exacto. Parecidas: marketing:competitive-brief (instalada), sales:competitive-intelligence, ecc:market-research. | Crear (propia) | `competitor-research` | WEBS DE TRABAJO/.claude/skills/competitor-research/ | COM, EST |
| 74 | `competitor-monitoring` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `competitor-research` | `competitor-research` | WEBS DE TRABAJO/.claude/skills/competitor-research/ | COM, EST |
| 75 | `market-analysis` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `competitor-research` | `competitor-research` | WEBS DE TRABAJO/.claude/skills/competitor-research/ | COM, EST |
| 76 | `market-opportunity-research` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `business-strategy` | `business-strategy` | central-os/.claude/skills/business-strategy/ | EST, DIR |
| 77 | `pricing-intelligence` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `competitor-research` | `competitor-research` | WEBS DE TRABAJO/.claude/skills/competitor-research/ | COM, EST |
| 78 | `competitor-keyword-gap` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `seo-keyword-research` | `seo-keyword-research` | WEBS DE TRABAJO/.claude/skills/seo-keyword-research/ | SEO, COM |
| 79 | `competitor-backlink-analysis` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `local-seo-google-maps` | `local-seo-google-maps` | WEBS DE TRABAJO/.claude/skills/local-seo-google-maps/ | SEO, COM |
| 80 | `google-maps-competitor-analysis` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `local-seo-google-maps` | `local-seo-google-maps` | WEBS DE TRABAJO/.claude/skills/local-seo-google-maps/ | SEO, COM |
| 81 | `customer-demand-analysis` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `seo-keyword-research` | `seo-keyword-research` | WEBS DE TRABAJO/.claude/skills/seo-keyword-research/ | SEO, COM |
| 82 | `business-opportunity-detection` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `business-strategy` | `business-strategy` | central-os/.claude/skills/business-strategy/ | EST, DIR |

## F. Marketing y publicidad (83–99)

| # | Skill | Comprobación | Estado previsto | Implementación | Ubicación | Agentes |
|---|---|---|---|---|---|---|
| 83 | `marketing-strategy` | Sin nombre exacto. Parecida instalada: marketing:campaign-plan. | Cubierta por `marketing:campaign-plan` | `marketing:campaign-plan` | Plugin marketing (campaign-plan) | ANU |
| 84 | `google-ads-specialist` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `advertising-strategy` | `advertising-strategy` | WEBS DE TRABAJO/.claude/skills/advertising-strategy/ | ANU |
| 85 | `meta-ads-specialist` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `advertising-strategy` | `advertising-strategy` | WEBS DE TRABAJO/.claude/skills/advertising-strategy/ | ANU |
| 86 | `ad-copywriting` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `advertising-strategy` | `advertising-strategy` | WEBS DE TRABAJO/.claude/skills/advertising-strategy/ | ANU |
| 87 | `advertising-strategy` | Sin nombre exacto en las fuentes revisadas. | Crear (propia) | `advertising-strategy` | WEBS DE TRABAJO/.claude/skills/advertising-strategy/ | ANU |
| 88 | `campaign-optimization` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `advertising-strategy` | `advertising-strategy` | WEBS DE TRABAJO/.claude/skills/advertising-strategy/ | ANU |
| 89 | `marketing-budget-allocation` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `advertising-strategy` | `advertising-strategy` | WEBS DE TRABAJO/.claude/skills/advertising-strategy/ | ANU |
| 90 | `marketing-analytics` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `search-console-analysis` | `search-console-analysis` | WEBS DE TRABAJO/.claude/skills/search-console-analysis/ | SEO, ANU |
| 91 | `conversion-rate-optimization` | Sin nombre exacto en las fuentes revisadas. | Crear (propia) | `conversion-rate-optimization` | WEBS DE TRABAJO/.claude/skills/conversion-rate-optimization/ | ANU, SEO, SOL |
| 92 | `lead-generation` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `conversion-rate-optimization` | `conversion-rate-optimization` | WEBS DE TRABAJO/.claude/skills/conversion-rate-optimization/ | ANU, SEO, SOL |
| 93 | `sales-funnel-optimization` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `conversion-rate-optimization` | `conversion-rate-optimization` | WEBS DE TRABAJO/.claude/skills/conversion-rate-optimization/ | ANU, SEO, SOL |
| 94 | `landing-page-optimization` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `conversion-rate-optimization` | `conversion-rate-optimization` | WEBS DE TRABAJO/.claude/skills/conversion-rate-optimization/ | ANU, SEO, SOL |
| 95 | `customer-acquisition-cost` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `advertising-strategy` | `advertising-strategy` | WEBS DE TRABAJO/.claude/skills/advertising-strategy/ | ANU |
| 96 | `return-on-ad-spend` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `advertising-strategy` | `advertising-strategy` | WEBS DE TRABAJO/.claude/skills/advertising-strategy/ | ANU |
| 97 | `remarketing-strategy` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `advertising-strategy` | `advertising-strategy` | WEBS DE TRABAJO/.claude/skills/advertising-strategy/ | ANU |
| 98 | `marketing-reporting` | Sin nombre exacto. Parecida instalada: marketing:performance-report. | Cubierta por `marketing:performance-report` | `marketing:performance-report` | Plugin marketing (performance-report) | ANU, SEO |
| 99 | `creative-testing` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `advertising-strategy` | `advertising-strategy` | WEBS DE TRABAJO/.claude/skills/advertising-strategy/ | ANU |

## G. Finanzas y contabilidad (100–117)

| # | Skill | Comprobación | Estado previsto | Implementación | Ubicación | Agentes |
|---|---|---|---|---|---|---|
| 100 | `financial-analysis` | Sin nombre exacto en las fuentes revisadas. | Crear (propia) | `financial-analysis` | central-os/.claude/skills/financial-analysis/ | FIN, EST |
| 101 | `cash-flow-management` | Sin nombre exacto. Parecida: small-business:cash-flow-snapshot (oficial). | Cubierta por `financial-analysis` | `financial-analysis` | central-os/.claude/skills/financial-analysis/ | FIN, EST |
| 102 | `budget-forecasting` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `financial-analysis` | `financial-analysis` | central-os/.claude/skills/financial-analysis/ | FIN, EST |
| 103 | `expense-categorization` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `bank-statement-parsing` | `bank-statement-parsing` | central-os/.claude/skills/bank-statement-parsing/ | BAN |
| 104 | `income-tracking` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `monthly-financial-close` | `monthly-financial-close` | central-os/.claude/skills/monthly-financial-close/ | FIN |
| 105 | `bank-reconciliation` | Sin nombre exacto. Parecida: finance:reconciliation (oficial, pensada para contabilidad de empresa). | Crear (propia) | `bank-reconciliation` | central-os/.claude/skills/bank-reconciliation/ | BAN, FIN |
| 106 | `financial-reporting` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `central-os-report-generation` | `central-os-report-generation` | central-os/.claude/skills/central-os-report-generation/ | DIR, FIN, SEO, ANU, EST |
| 107 | `business-profitability` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `financial-analysis` | `financial-analysis` | central-os/.claude/skills/financial-analysis/ | FIN, EST |
| 108 | `profit-margin-analysis` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `financial-analysis` | `financial-analysis` | central-os/.claude/skills/financial-analysis/ | FIN, EST |
| 109 | `monthly-financial-close` | Sin nombre exacto. Parecidas: finance:close-management, small-business:close-month (oficiales). | Crear (propia) | `monthly-financial-close` | central-os/.claude/skills/monthly-financial-close/ | FIN |
| 110 | `expense-anomaly-detection` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `monthly-financial-close` | `monthly-financial-close` | central-os/.claude/skills/monthly-financial-close/ | FIN |
| 111 | `recurring-expense-monitoring` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `monthly-financial-close` | `monthly-financial-close` | central-os/.claude/skills/monthly-financial-close/ | FIN |
| 112 | `financial-planning` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `financial-analysis` | `financial-analysis` | central-os/.claude/skills/financial-analysis/ | FIN, EST |
| 113 | `investment-analysis` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `business-strategy` | `business-strategy` | central-os/.claude/skills/business-strategy/ | EST, DIR |
| 114 | `financial-risk-assessment` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `financial-analysis` | `financial-analysis` | central-os/.claude/skills/financial-analysis/ | FIN, EST |
| 115 | `revenue-forecasting` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `financial-analysis` | `financial-analysis` | central-os/.claude/skills/financial-analysis/ | FIN, EST |
| 116 | `business-unit-analysis` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `financial-analysis` | `financial-analysis` | central-os/.claude/skills/financial-analysis/ | FIN, EST |
| 117 | `financial-data-validation` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `central-os-data-contracts` | `central-os-data-contracts` | central-os/.claude/skills/central-os-data-contracts/ | Todos |

## H. Estrategia empresarial (118–130)

| # | Skill | Comprobación | Estado previsto | Implementación | Ubicación | Agentes |
|---|---|---|---|---|---|---|
| 118 | `business-strategy` | Sin nombre exacto en las fuentes revisadas. | Crear (propia) | `business-strategy` | central-os/.claude/skills/business-strategy/ | EST, DIR |
| 119 | `business-intelligence` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `central-os-business-intelligence` | `central-os-business-intelligence` | central-os/.claude/skills/central-os-business-intelligence/ | DIR, EST |
| 120 | `strategic-planning` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `business-strategy` | `business-strategy` | central-os/.claude/skills/business-strategy/ | EST, DIR |
| 121 | `business-performance-analysis` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `central-os-business-intelligence` | `central-os-business-intelligence` | central-os/.claude/skills/central-os-business-intelligence/ | DIR, EST |
| 122 | `revenue-growth-strategy` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `business-strategy` | `business-strategy` | central-os/.claude/skills/business-strategy/ | EST, DIR |
| 123 | `business-scaling` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `business-strategy` | `business-strategy` | central-os/.claude/skills/business-strategy/ | EST, DIR |
| 124 | `investment-prioritization` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `business-strategy` | `business-strategy` | central-os/.claude/skills/business-strategy/ | EST, DIR |
| 125 | `business-kpi-monitoring` | Sin nombre exacto. Parecida: small-business:business-pulse (oficial). | Cubierta por `central-os-business-intelligence` | `central-os-business-intelligence` | central-os/.claude/skills/central-os-business-intelligence/ | DIR, EST |
| 126 | `monthly-business-review` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `central-os-report-generation` | `central-os-report-generation` | central-os/.claude/skills/central-os-report-generation/ | DIR, FIN, SEO, ANU, EST |
| 127 | `decision-support` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `business-strategy` | `business-strategy` | central-os/.claude/skills/business-strategy/ | EST, DIR |
| 128 | `scenario-planning` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `business-strategy` | `business-strategy` | central-os/.claude/skills/business-strategy/ | EST, DIR |
| 129 | `resource-allocation` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `business-strategy` | `business-strategy` | central-os/.claude/skills/business-strategy/ | EST, DIR |
| 130 | `business-risk-management` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `business-strategy` | `business-strategy` | central-os/.claude/skills/business-strategy/ | EST, DIR |

## I. Clientes y ventas (131–144)

| # | Skill | Comprobación | Estado previsto | Implementación | Ubicación | Agentes |
|---|---|---|---|---|---|---|
| 131 | `lead-management` | Sin nombre exacto. Parecidas: sales:lead-triage, small-business:speed-to-lead (oficiales). | Crear (propia) | `lead-management` | central-os/.claude/skills/lead-management/ | SOL |
| 132 | `sales-follow-up` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `lead-management` | `lead-management` | central-os/.claude/skills/lead-management/ | SOL |
| 133 | `customer-communication` | Sin nombre exacto en las fuentes revisadas. | Crear (propia) | `customer-communication` | central-os/.claude/skills/customer-communication/ | SOL |
| 134 | `customer-relationship-management` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `lead-management` | `lead-management` | central-os/.claude/skills/lead-management/ | SOL |
| 135 | `customer-segmentation` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `lead-management` | `lead-management` | central-os/.claude/skills/lead-management/ | SOL |
| 136 | `sales-pipeline-management` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `lead-management` | `lead-management` | central-os/.claude/skills/lead-management/ | SOL |
| 137 | `lead-scoring` | Sin nombre exacto. Parecida: sales:lead-triage (oficial). | Cubierta por `lead-management` | `lead-management` | central-os/.claude/skills/lead-management/ | SOL |
| 138 | `customer-retention` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `customer-communication` | `customer-communication` | central-os/.claude/skills/customer-communication/ | SOL |
| 139 | `customer-service` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `customer-communication` | `customer-communication` | central-os/.claude/skills/customer-communication/ | SOL |
| 140 | `customer-feedback-analysis` | Sin nombre exacto. Parecida: sales:customer-voice (oficial). | Cubierta por `customer-communication` | `customer-communication` | central-os/.claude/skills/customer-communication/ | SOL |
| 141 | `sales-conversion-analysis` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `lead-management` | `lead-management` | central-os/.claude/skills/lead-management/ | SOL |
| 142 | `quotation-management` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `lead-management` | `lead-management` | central-os/.claude/skills/lead-management/ | SOL |
| 143 | `customer-response-drafting` | Sin nombre exacto. Parecida: customer-support:draft-response (oficial). | Cubierta por `customer-communication` | `customer-communication` | central-os/.claude/skills/customer-communication/ | SOL |
| 144 | `missed-lead-detection` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `lead-management` | `lead-management` | central-os/.claude/skills/lead-management/ | SOL |

## J. Agenda y productividad (145–155)

| # | Skill | Comprobación | Estado previsto | Implementación | Ubicación | Agentes |
|---|---|---|---|---|---|---|
| 145 | `calendar-management` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `daily-planning` | `daily-planning` | central-os/.claude/skills/daily-planning/ | AGE |
| 146 | `task-prioritization` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `daily-planning` | `daily-planning` | central-os/.claude/skills/daily-planning/ | AGE |
| 147 | `daily-planning` | Sin nombre exacto en las fuentes revisadas. | Crear (propia) | `daily-planning` | central-os/.claude/skills/daily-planning/ | AGE |
| 148 | `weekly-planning` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `daily-planning` | `daily-planning` | central-os/.claude/skills/daily-planning/ | AGE |
| 149 | `deadline-monitoring` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `daily-planning` | `daily-planning` | central-os/.claude/skills/daily-planning/ | AGE |
| 150 | `reminder-management` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `central-os-notification-management` | `central-os-notification-management` | central-os/.claude/skills/central-os-notification-management/ | DIR, AGE, FIN, SOL |
| 151 | `meeting-preparation` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `daily-planning` | `daily-planning` | central-os/.claude/skills/daily-planning/ | AGE |
| 152 | `schedule-conflict-detection` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `daily-planning` | `daily-planning` | central-os/.claude/skills/daily-planning/ | AGE |
| 153 | `personal-productivity` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `daily-planning` | `daily-planning` | central-os/.claude/skills/daily-planning/ | AGE |
| 154 | `project-management` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `daily-planning` | `daily-planning` | central-os/.claude/skills/daily-planning/ | AGE |
| 155 | `workload-management` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `daily-planning` | `daily-planning` | central-os/.claude/skills/daily-planning/ | AGE |

## K. Banco y documentos (156–166)

| # | Skill | Comprobación | Estado previsto | Implementación | Ubicación | Agentes |
|---|---|---|---|---|---|---|
| 156 | `bank-statement-parsing` | Sin nombre exacto en las fuentes revisadas. | Crear (propia) | `bank-statement-parsing` | central-os/.claude/skills/bank-statement-parsing/ | BAN |
| 157 | `pdf-data-extraction` | Sin nombre exacto. Cubierta por la skill pdf (instalada). | Cubierta por `document-skills` | `document-skills` | Plugin anthropic-skills: pdf, xlsx, docx, pptx | BAN, FIN, DIR |
| 158 | `excel-data-analysis` | Sin nombre exacto. Cubierta por la skill xlsx (instalada). | Cubierta por `document-skills` | `document-skills` | Plugin anthropic-skills: pdf, xlsx, docx, pptx | BAN, FIN, DIR |
| 159 | `csv-data-processing` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `bank-statement-parsing` | `bank-statement-parsing` | central-os/.claude/skills/bank-statement-parsing/ | BAN |
| 160 | `financial-document-validation` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `bank-reconciliation` | `bank-reconciliation` | central-os/.claude/skills/bank-reconciliation/ | BAN, FIN |
| 161 | `transaction-classification` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `bank-statement-parsing` | `bank-statement-parsing` | central-os/.claude/skills/bank-statement-parsing/ | BAN |
| 162 | `duplicate-transaction-detection` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `bank-statement-parsing` | `bank-statement-parsing` | central-os/.claude/skills/bank-statement-parsing/ | BAN |
| 163 | `bank-transaction-matching` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `bank-reconciliation` | `bank-reconciliation` | central-os/.claude/skills/bank-reconciliation/ | BAN, FIN |
| 164 | `receipt-processing` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `bank-reconciliation` | `bank-reconciliation` | central-os/.claude/skills/bank-reconciliation/ | BAN, FIN |
| 165 | `invoice-processing` | Sin nombre exacto. Parecida: small-business:ap-processor (oficial). | Cubierta por `bank-reconciliation` | `bank-reconciliation` | central-os/.claude/skills/bank-reconciliation/ | BAN, FIN |
| 166 | `document-reconciliation` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `bank-reconciliation` | `bank-reconciliation` | central-os/.claude/skills/bank-reconciliation/ | BAN, FIN |

## L. Seguridad y protección (167–180)

| # | Skill | Comprobación | Estado previsto | Implementación | Ubicación | Agentes |
|---|---|---|---|---|---|---|
| 167 | `security-audit` | Sin nombre exacto. Parecidas: /security-review (instalado), plugin security-guidance (oficial, con hooks). | Crear (propia) | `security-audit` | central-os/.claude/skills/security-audit/ | DES |
| 168 | `privacy-data-protection` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `security-audit` | `security-audit` | central-os/.claude/skills/security-audit/ | DES |
| 169 | `secret-management` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `security-audit` | `security-audit` | central-os/.claude/skills/security-audit/ | DES |
| 170 | `authentication-security` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `security-audit` | `security-audit` | central-os/.claude/skills/security-audit/ | DES |
| 171 | `authorization-management` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `central-os-permission-management` | `central-os-permission-management` | central-os/.claude/skills/central-os-permission-management/ | Todos |
| 172 | `supabase-rls-audit` | Sin nombre exacto en las fuentes revisadas. | Duplicada de #40 | `supabase-engineering` | central-os/.claude/skills/supabase-engineering/ | DES |
| 173 | `sql-injection-prevention` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `security-audit` | `security-audit` | central-os/.claude/skills/security-audit/ | DES |
| 174 | `dependency-security-audit` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `security-audit` | `security-audit` | central-os/.claude/skills/security-audit/ | DES |
| 175 | `vulnerability-assessment` | Sin nombre exacto. Parecida: plugin claude-security (oficial). | Cubierta por `security-audit` | `security-audit` | central-os/.claude/skills/security-audit/ | DES |
| 176 | `api-security` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `security-audit` | `security-audit` | central-os/.claude/skills/security-audit/ | DES |
| 177 | `data-access-control` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `central-os-permission-management` | `central-os-permission-management` | central-os/.claude/skills/central-os-permission-management/ | Todos |
| 178 | `backup-and-recovery` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `central-os-error-recovery` | `central-os-error-recovery` | central-os/.claude/skills/central-os-error-recovery/ | Todos |
| 179 | `audit-logging` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `central-os-audit-trail` | `central-os-audit-trail` | central-os/.claude/skills/central-os-audit-trail/ | Todos |
| 180 | `change-risk-assessment` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `central-os-proposal-engine` | `central-os-proposal-engine` | central-os/.claude/skills/central-os-proposal-engine/ | Todos |

## M. Inteligencia artificial y agentes (181–196)

| # | Skill | Comprobación | Estado previsto | Implementación | Ubicación | Agentes |
|---|---|---|---|---|---|---|
| 181 | `agent-design` | Sin nombre exacto en las fuentes revisadas. | Crear (propia) | `agent-design` | central-os/.claude/skills/agent-design/ | DES, DIR |
| 182 | `multi-agent-orchestration` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `central-os-orchestration` | `central-os-orchestration` | central-os/.claude/skills/central-os-orchestration/ | DIR |
| 183 | `agent-evaluation` | Sin nombre exacto. claude-api (instalada) tiene «build-eval». | Cubierta por `central-os-agent-quality-control` | `central-os-agent-quality-control` | central-os/.claude/skills/central-os-agent-quality-control/ | DIR |
| 184 | `agent-quality-control` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `central-os-agent-quality-control` | `central-os-agent-quality-control` | central-os/.claude/skills/central-os-agent-quality-control/ | DIR |
| 185 | `prompt-engineering` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `agent-design` | `agent-design` | central-os/.claude/skills/agent-design/ | DES, DIR |
| 186 | `context-engineering` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `central-os-token-optimization` | `central-os-token-optimization` | central-os/.claude/skills/central-os-token-optimization/ | Todos |
| 187 | `token-optimization` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `central-os-token-optimization` | `central-os-token-optimization` | central-os/.claude/skills/central-os-token-optimization/ | Todos |
| 188 | `prompt-caching` | Sin nombre exacto como skill. Documentado en claude-api (instalada). | Cubierta por `central-os-token-optimization` | `central-os-token-optimization` | central-os/.claude/skills/central-os-token-optimization/ | Todos |
| 189 | `llm-cost-optimization` | Sin nombre exacto. claude-api (instalada) tiene «cost-optimize». | Cubierta por `central-os-token-optimization` | `central-os-token-optimization` | central-os/.claude/skills/central-os-token-optimization/ | Todos |
| 190 | `tool-calling-design` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `agent-design` | `agent-design` | central-os/.claude/skills/agent-design/ | DES, DIR |
| 191 | `agent-memory-design` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `central-os-memory-management` | `central-os-memory-management` | central-os/.claude/skills/central-os-memory-management/ | DIR, Todos (lectura) |
| 192 | `agent-observability` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `central-os-audit-trail` | `central-os-audit-trail` | central-os/.claude/skills/central-os-audit-trail/ | Todos |
| 193 | `agent-error-handling` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `central-os-error-recovery` | `central-os-error-recovery` | central-os/.claude/skills/central-os-error-recovery/ | Todos |
| 194 | `agent-permission-boundaries` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `central-os-permission-management` | `central-os-permission-management` | central-os/.claude/skills/central-os-permission-management/ | Todos |
| 195 | `human-in-the-loop` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `central-os-proposal-engine` | `central-os-proposal-engine` | central-os/.claude/skills/central-os-proposal-engine/ | Todos |
| 196 | `agent-performance-monitoring` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `central-os-token-optimization` | `central-os-token-optimization` | central-os/.claude/skills/central-os-token-optimization/ | Todos |

## N. Informes y análisis de datos (197–205)

| # | Skill | Comprobación | Estado previsto | Implementación | Ubicación | Agentes |
|---|---|---|---|---|---|---|
| 197 | `executive-reporting` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `central-os-report-generation` | `central-os-report-generation` | central-os/.claude/skills/central-os-report-generation/ | DIR, FIN, SEO, ANU, EST |
| 198 | `data-visualization` | Existe: data:data-visualization (knowledge-work-plugins, oficial); dataviz ya instalada. | Cubierta por `dataviz` | `dataviz` | Skill integrada dataviz | DIR, FIN, SEO, EST |
| 199 | `statistical-analysis` | Existe: data:statistical-analysis (knowledge-work-plugins, oficial). | Adaptar de oficial | `statistical-analysis` | central-os/.claude/skills/statistical-analysis/ (base: data:statistical-analysis) | FIN, EST, SEO |
| 200 | `trend-detection` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `central-os-business-intelligence` | `central-os-business-intelligence` | central-os/.claude/skills/central-os-business-intelligence/ | DIR, EST |
| 201 | `anomaly-detection` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `central-os-business-intelligence` | `central-os-business-intelligence` | central-os/.claude/skills/central-os-business-intelligence/ | DIR, EST |
| 202 | `kpi-analysis` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `central-os-business-intelligence` | `central-os-business-intelligence` | central-os/.claude/skills/central-os-business-intelligence/ | DIR, EST |
| 203 | `comparative-analysis` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `central-os-business-intelligence` | `central-os-business-intelligence` | central-os/.claude/skills/central-os-business-intelligence/ | DIR, EST |
| 204 | `business-dashboard-design` | Sin nombre exacto. Cubierta por dataviz (instalada). | Cubierta por `dataviz` | `dataviz` | Skill integrada dataviz | DIR, FIN, SEO, EST |
| 205 | `automated-report-generation` | Sin nombre exacto en las fuentes revisadas. | Cubierta por `central-os-report-generation` | `central-os-report-generation` | central-os/.claude/skills/central-os-report-generation/ | DIR, FIN, SEO, ANU, EST |
