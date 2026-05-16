# Email Slicer — Automação de E-mails HTML

## Visão

Ferramenta web para transformar uma arte de e-mail (PNG/JPG) em HTML pronto para disparo em poucos cliques. Foco em velocidade operacional, não em complexidade.

**Problema:** Processo manual (Photoshop → fatias → upload → URLs → tabelas HTML) consome tempo em tarefas repetitivas e mecânicas.

**Solução:** Upload da arte → cortes visuais → upload automático → HTML gerado → download.

---

## Público-Alvo

- Freelancers de e-mail marketing
- Agências com volume alto
- Equipes de CRM e marketing promocional
- Operações que disparam e-mails simples com frequência

---

## MVP — Escopo da Primeira Versão

| Funcionalidade | Descrição |
|---|---|
| Upload de arte | PNG, JPG, WEBP — drag & drop |
| Editor de cortes | Linhas horizontais ajustáveis por drag |
| Atribuição de links | Cada fatia pode ter link ou ser visual |
| Upload automático | Imagens vão para Storage e retornam URLs |
| Geração de HTML | Tabelas compatíveis com clientes de e-mail |
| Preview | Visualização fiel a 600px antes de exportar |
| Download | Arquivo `.html` pronto para uso |

**Fora do MVP:** drag-and-drop de blocos, editor de texto, templates, multi-usuário, analytics.

---

## Stack Técnica

### Frontend
```
React 18 + TypeScript (strict)
Vite — build rápido, DX melhor que CRA
Tailwind CSS v3
shadcn/ui — componentes acessíveis, zero overhead
Zustand — state global simples (slices, links, html gerado)
TanStack Query — async state (upload, geração)
Fabric.js — editor canvas para os cortes
Zod — validação de inputs
```

### Backend / Infra
```
Supabase Storage — upload + URLs públicas (free tier generoso)
Supabase Edge Functions — lógica serverless (opcional no MVP)
```

### IA (assistente, não núcleo)
```
Claude Haiku ou Gemini Flash
Uso: gerir estrutura HTML, sugerir alt texts, ajustar blocos
Custo baixo — prompts simples e bem estruturados
```

---

## Arquitetura de Pastas

```
src/
├── components/
│   ├── upload/
│   │   └── ImageUploader.tsx       # Drag & drop, validação
│   ├── editor/
│   │   ├── SliceEditor.tsx         # Canvas + linhas de corte
│   │   ├── SliceHandle.tsx         # Handle arrastável por linha
│   │   └── LinkAssigner.tsx        # Modal: link por fatia
│   ├── preview/
│   │   ├── HtmlPreview.tsx         # iframe 600px
│   │   └── HtmlCode.tsx            # Código com copy button
│   └── ui/                         # shadcn/ui re-exports
├── stores/
│   └── emailStore.ts               # Zustand: imagem, slices, links, html
├── services/
│   ├── storageService.ts           # Upload → Supabase, retorna URLs
│   ├── htmlGenerator.ts            # Monta tabelas HTML a partir dos slices
│   └── aiService.ts                # Chamadas IA (opcional no MVP)
├── hooks/
│   ├── useImageUpload.ts
│   └── useSliceEditor.ts
├── lib/
│   ├── supabase.ts                 # Client Supabase
│   └── emailHtmlTemplate.ts       # Template base 600px com inline CSS
├── types/
│   └── email.ts                   # Slice, LinkConfig, EmailConfig
└── pages/
    ├── UploadPage.tsx
    ├── EditorPage.tsx
    └── PreviewPage.tsx
```

---

## Fluxo do Usuário

```
1. Upload
   └── Drag & drop ou clique → validação de formato/tamanho

2. Editor de Cortes
   ├── Arte exibida em canvas (Fabric.js)
   ├── Usuário arrasta linhas horizontais para definir fatias
   ├── Cada fatia listada à direita com preview miniatura
   └── Por fatia: campo de link (ou marcar como "sem link")

3. Processamento
   ├── Clique em "Gerar E-mail"
   ├── Imagens cortadas via Canvas API
   ├── Upload batch para Supabase Storage
   └── URLs retornadas e inseridas no HTML

4. Preview & Export
   ├── Preview em iframe 600px (fiel ao cliente de e-mail)
   ├── Visualização do HTML gerado
   ├── Botão copiar HTML
   └── Botão download .html
```

---

## Estrutura HTML Gerada

```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0;padding:0;background:#ffffff;">
  <table width="600" cellpadding="0" cellspacing="0" border="0" align="center"
         style="margin:0 auto;">
    <!-- Fatia com link -->
    <tr>
      <td>
        <a href="https://exemplo.com/produto" target="_blank"
           style="display:block;line-height:0;">
          <img src="https://cdn.supabase.../slice-01.jpg"
               width="600" alt="" border="0"
               style="display:block;width:100%;max-width:600px;">
        </a>
      </td>
    </tr>
    <!-- Fatia visual (sem link) -->
    <tr>
      <td style="line-height:0;">
        <img src="https://cdn.supabase.../slice-02.jpg"
             width="600" alt="" border="0"
             style="display:block;width:100%;max-width:600px;">
      </td>
    </tr>
  </table>
</body>
</html>
```

**Compatibilidade:** Outlook, Gmail, Yahoo Mail, Apple Mail — estrutura em tabelas, inline CSS, sem CSS Grid/Flexbox.

---

## Padrões do Projeto

### TypeScript
- `strict: true` no tsconfig
- Sem `any` explícito
- Types em `src/types/`, interfaces co-locadas com componente quando específicas

### State Management
- Zustand store único `emailStore` com slices, links, html gerado, status de upload
- TanStack Query para operações async (upload, AI calls)
- Estado local com `useState` apenas para UI efêmera (hover, modal aberto)

### Componentes
- Componentes pequenos e focados — um arquivo, uma responsabilidade
- Props tipadas com interface explícita
- Sem prop drilling além de 2 níveis — usar store

### Estilo
- Tailwind classes — sem CSS modules, sem styled-components
- shadcn/ui para componentes base (Button, Dialog, Input, Toast)
- Tema neutro, UI funcional — não é produto de consumo final

### Erros e Loading
- Toast para feedback de operações (upload, geração, erro)
- Skeleton nos previews durante carregamento
- Erros de upload mostrados inline por fatia

---

## Variáveis de Ambiente

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_SUPABASE_BUCKET=email-assets
VITE_AI_API_KEY=          # Opcional no MVP
VITE_AI_MODEL=claude-haiku-4-5-20251001
```

---

## Roadmap Pós-MVP

| Fase | Funcionalidade |
|---|---|
| v1.1 | Histórico de projetos (Supabase DB) |
| v1.2 | Templates de estrutura pré-definidos |
| v1.3 | Variáveis dinâmicas (nome, cupom) |
| v1.4 | Detecção automática de cortes via IA |
| v2.0 | Multi-usuário, workspaces, SaaS |

---

## Anti-Spam

- HTML limpo, sem scripts
- Poucas âncoras por e-mail
- Sem excess de elementos aninhados
- `alt` vazio em imagens decorativas
- Estrutura linear, sem CSS complexo

---

## Filosofia

> Velocidade operacional acima de tudo. O sistema transforma um processo de 20 minutos em 3 cliques.
