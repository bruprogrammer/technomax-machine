# Technomax Machine - Manutenção de Máquinas Pesadas

Site profissional para empresa especializada em manutenção de máquinas pesadas (Caterpillar, Volvo e similares).

## 🚀 Tecnologias

- **Frontend:** HTML5, CSS3, JavaScript (Fetch API)
- **Backend:** Node.js, Express
- **E-mail:** Nodemailer (SMTP)
- **Segurança:** Helmet, Rate Limiting, CORS

## 📋 Funcionalidades

- ✅ Formulário de contato com validação
- ✅ Envio automático de e-mails (admin + cliente)
- ✅ Armazenamento local de contatos (JSON)
- ✅ Design responsivo
- ✅ Proteção contra spam (rate limiting)

## 🛠️ Como executar localmente

```bash
# Clone o projeto
git clone https://github.com/SEU-USUARIO/technomax-machine.git

# Entre na pasta
cd technomax-machine

# Instale as dependências
npm install

# Configure as variáveis de ambiente (crie um arquivo .env)
cp .env.example .env
# Edite o .env com seus dados de e-mail

# Execute o servidor
npm run dev