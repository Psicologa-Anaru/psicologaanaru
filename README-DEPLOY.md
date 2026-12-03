# LP — Anaru Martins Leite · Psicóloga (CRP 24/03388)

Site estático (HTML + CSS + JS puros), no mesmo padrão da Refuge. Sem build obrigatório: a pasta `site/` já é o que vai para o ar.

## Antes de publicar
1. **Domínio**: trocar `{{DOMINIO}}` (sem `https://`) em `index.html`, `politica-de-privacidade.html`, `termos-de-uso.html`, `404.html`, `robots.txt` e `sitemap.xml`.
   ```bash
   cd ~/HING/anaruPsicologa/site
   grep -rl "{{DOMINIO}}" . | xargs sed -i 's/{{DOMINIO}}/anarumartins.com.br/g'
   ```
2. **GA4 (opcional)**: colocar o ID no atributo `data-ga` da tag `<html>` das 3 páginas, ex.: `<html lang="pt-BR" data-ga="G-XXXXXXX">`.
   - Sem ID, o aviso de cookies não abre automaticamente e o GA4 fica desativado. O mapa da home carrega ao chegar perto da seção de endereço.
   - Com ID, o GA4 só carrega depois do "Aceitar". Evento de conversão: `whatsapp_click` (parâmetro `cta_local` diz qual botão).
3. Conferir com a Anaru os itens de `../_briefing/VALIDAR.md`.

## Deploy (Vercel)
```bash
cd ~/HING/anaruPsicologa/site
npx vercel --prod
```
`vercel.json` já traz CSP, HSTS e cache. `_headers` é o equivalente para Netlify/Cloudflare Pages.

## Testar local
```bash
cd ~/HING/anaruPsicologa/site && python3 -m http.server 8080
# abrir http://localhost:8080
```

## Estrutura
- `assets/css/main.css` — tokens (paleta do consultório), componentes e seções
- `assets/js/main.js` — header, menu, carrossel, mapa sob clique, barra de WhatsApp mobile, consentimento + GA4
- `assets/img/` — WebP + AVIF responsivos (hero com recorte, consultório, marca vetorizada)
- `assets/fonts/` — Poppins (300/400/500/700) + Cormorant itálico (ênfase)

## Trocar a fonte de ênfase
Para usar só Poppins, adicione `class="no-serif"` na tag `<html>`.
