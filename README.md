# SliceKit

Ferramenta web para transformar uma arte de e-mail marketing (PNG/JPG) em HTML pronto para disparo — em poucos cliques.

## O problema

Criar e-mails simples exige um processo manual repetitivo:

1. Criar o layout no Photoshop
2. Fazer os cortes da arte
3. Exportar as imagens
4. Subir para um servidor
5. Pegar as URLs manualmente
6. Montar as tabelas HTML
7. Inserir links em cada CTA

Mesmo sendo simples, esse processo consome muito tempo operacional.

## A solução

```
Upload da arte → Editor de cortes → Upload automático → HTML gerado → Download
```

O SliceKit automatiza todo esse fluxo. O resultado é um HTML compatível com Outlook, Gmail, Yahoo Mail e Apple Mail — pronto para usar em qualquer plataforma de disparo.

## Funcionalidades

- **Upload** — drag & drop ou clique (PNG, JPG, WEBP, até 20MB)
- **Editor de cortes horizontal** — clique para adicionar faixas, arraste para ajustar, inputs de pixel exato
- **Editor de cortes vertical por linha** — subdivide faixas em colunas independentes, igual ao Photoshop
- **Numeração visual** — cada célula exibe seu número no canvas e no painel lateral
- **Atribuição de links** — cada célula pode ter um link clicável ou ser apenas visual
- **Upload automático** — imagens cortadas vão direto para o Supabase Storage com URLs públicas
- **Preview fiel** — visualização em iframe 600px antes de exportar
- **Exportação** — copia HTML ou faz download do `.html` pronto

## HTML gerado

Estrutura compatível com clientes de e-mail:

- Tabelas aninhadas (sem CSS Grid ou Flexbox)
- Inline styles + CSS no `<head>` com fixes para Outlook, Gmail, Apple Mail
- Media query para responsividade mobile
- `class="hero-img"` na primeira faixa, `class="full-img"` nas demais
- Colunas com `width` fixo em px e `valign="top"`
- Comentários com número e URL de cada imagem

## Stack

| Camada | Tecnologia |
|--------|-----------|
| Frontend | React 19 + TypeScript + Vite |
| Estilos | Tailwind CSS v4 |
| Estado | Zustand |
| Storage | Supabase Storage |
| Canvas | Canvas API nativa |

## Configuração

### 1. Instalar dependências

```bash
npm install
```

### 2. Configurar variáveis de ambiente

Crie um arquivo `.env.local` na raiz do projeto:

```env
VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=sua_anon_key_aqui
VITE_SUPABASE_BUCKET=nome-do-bucket
```

### 3. Configurar Supabase Storage

1. Crie um projeto em [supabase.com](https://supabase.com)
2. Vá em **Storage → New bucket** — marque como **Public**
3. No **SQL Editor**, execute:

```sql
CREATE POLICY "allow anon uploads"
ON storage.objects
FOR INSERT TO anon
WITH CHECK (bucket_id = 'nome-do-bucket');

CREATE POLICY "allow public read"
ON storage.objects
FOR SELECT TO public
USING (bucket_id = 'nome-do-bucket');
```

### 4. Rodar

```bash
npm run dev
```

Acesse `http://localhost:5173`

## Fluxo de uso

1. **Upload** — arraste a arte do e-mail
2. **Cortes horizontais** — clique na imagem para dividir em faixas (modo vermelho)
3. **Cortes verticais** — mude para modo azul e clique dentro de uma faixa para criar colunas
4. **Links** — marque quais células são clicáveis e insira as URLs
5. **Gerar** — o sistema corta, faz upload e monta o HTML automaticamente
6. **Export** — visualize o preview, copie o HTML ou faça o download

## Scripts

```bash
npm run dev      # servidor de desenvolvimento
npm run build    # build de produção
npm run preview  # preview do build
npm run lint     # lint
```

## Público-alvo

- Freelancers de e-mail marketing
- Agências com volume alto de disparos
- Equipes de CRM e marketing promocional
- Operações que produzem e-mails simples com frequência
