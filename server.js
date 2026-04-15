const express = require('express');
const cors = require('cors');
const nodemailer = require('nodemailer');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const path = require('path');
const fs = require('fs').promises;
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(helmet({
    contentSecurityPolicy: false, // Permite recursos do front-end
}));
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Rate limiting para evitar spam
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: 5, // limite de 5 requisições por IP
    message: { error: 'Muitas tentativas. Aguarde 15 minutos.' }
});

// Configuração do transportador de e-mail
const transporter = nodemailer.createTransport({
    service: 'gmail', // Ou 'outlook', 'yahoo', ou configuração SMTP personalizada
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// Verificar conexão SMTP
transporter.verify((error, success) => {
    if (error) {
        console.error('❌ Erro na configuração do e-mail:', error);
    } else {
        console.log('✅ Servidor de e-mail pronto para envio');
    }
});

// Função para salvar contato em arquivo JSON (opcional)
async function saveContactToFile(contactData) {
    try {
        const filePath = path.join(__dirname, 'contatos.json');
        let contacts = [];
        
        try {
            const data = await fs.readFile(filePath, 'utf8');
            contacts = JSON.parse(data);
        } catch (err) {
            // Arquivo não existe, criar novo
        }
        
        contacts.push({
            ...contactData,
            id: Date.now(),
            dataRecebimento: new Date().toISOString()
        });
        
        await fs.writeFile(filePath, JSON.stringify(contacts, null, 2));
        console.log('✅ Contato salvo em arquivo');
    } catch (error) {
        console.error('❌ Erro ao salvar em arquivo:', error);
    }
}

// Função para enviar e-mail
async function sendEmail(contactData) {
    const { nome, email, telefone, mensagem, maquina } = contactData;
    
    // E-mail para o administrador
    const adminMailOptions = {
        from: `"Technomax Machine Site" <${process.env.EMAIL_USER}>`,
        to: process.env.ADMIN_EMAIL,
        subject: `📩 Novo Contato - ${nome} - Technomax Machine`,
        html: `
            <!DOCTYPE html>
            <html>
            <head>
                <style>
                    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                    .container { max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 10px; }
                    .header { background: #111; color: #c9a03d; padding: 15px; text-align: center; border-radius: 8px 8px 0 0; }
                    .content { padding: 20px; background: #f9f9f9; }
                    .field { margin-bottom: 15px; }
                    .label { font-weight: bold; color: #111; }
                    .footer { text-align: center; padding: 15px; font-size: 12px; color: #666; }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h2>📧 Novo Contato - Technomax Machine</h2>
                    </div>
                    <div class="content">
                        <div class="field"><span class="label">👤 Nome:</span> ${nome}</div>
                        <div class="field"><span class="label">📧 E-mail:</span> ${email}</div>
                        <div class="field"><span class="label">📱 Telefone:</span> ${telefone || 'Não informado'}</div>
                        <div class="field"><span class="label">🔧 Tipo de Máquina:</span> ${maquina || 'Não informado'}</div>
                        <div class="field"><span class="label">💬 Mensagem:</span></div>
                        <div class="field" style="background: white; padding: 12px; border-radius: 5px; border-left: 3px solid #c9a03d;">
                            ${mensagem.replace(/\n/g, '<br>')}
                        </div>
                    </div>
                    <div class="footer">
                        <p>Mensagem enviada através do site Technomax Machine em ${new Date().toLocaleString('pt-BR')}</p>
                    </div>
                </div>
            </body>
            </html>
        `
    };
    
    // E-mail de confirmação para o cliente
    const clientMailOptions = {
        from: `"Technomax Machine" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: '✅ Recebemos sua mensagem - Technomax Machine',
        html: `
            <!DOCTYPE html>
            <html>
            <head>
                <style>
                    body { font-family: Arial, sans-serif; line-height: 1.6; }
                    .container { max-width: 500px; margin: 0 auto; padding: 20px; }
                    .logo { color: #c9a03d; font-size: 24px; font-weight: bold; }
                    .btn { background: #c9a03d; color: #111; padding: 10px 20px; text-decoration: none; border-radius: 5px; }
                </style>
            </head>
            <body>
                <div class="container">
                    <h2 class="logo">Technomax Machine</h2>
                    <h3>Olá ${nome.split(' ')[0]}! 👋</h3>
                    <p>Recebemos sua mensagem e em breve um de nossos especialistas entrará em contato.</p>
                    <p><strong>Resumo do seu contato:</strong></p>
                    <ul>
                        <li>📞 Telefone: ${telefone || 'Não informado'}</li>
                        <li>🔧 Assunto: ${maquina || 'Manutenção de máquinas pesadas'}</li>
                    </ul>
                    <p>Nosso horário de atendimento é de segunda a sexta, das 7h às 18h.</p>
                    <p>Atenciosamente,<br><strong>Equipe Technomax Machine</strong></p>
                    <hr>
                    <small>Este é um e-mail automático. Por favor, não responda diretamente.</small>
                </div>
            </body>
            </html>
        `
    };
    
    try {
        // Enviar e-mail para o administrador
        await transporter.sendMail(adminMailOptions);
        console.log('✅ E-mail enviado para o administrador');
        
        // Enviar confirmação para o cliente
        await transporter.sendMail(clientMailOptions);
        console.log('✅ E-mail de confirmação enviado para o cliente');
        
        return { success: true };
    } catch (error) {
        console.error('❌ Erro ao enviar e-mail:', error);
        throw error;
    }
}

// Rota para receber o formulário de contato
app.post('/api/contato', limiter, async (req, res) => {
    try {
        const { nome, email, telefone, mensagem, maquina } = req.body;
        
        // Validação dos campos obrigatórios
        if (!nome || !email || !mensagem) {
            return res.status(400).json({ 
                error: 'Por favor, preencha nome, e-mail e mensagem.' 
            });
        }
        
        // Validação de e-mail
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ 
                error: 'E-mail inválido.' 
            });
        }
        
        // Sanitização básica
        const sanitizedData = {
            nome: nome.trim().replace(/[<>]/g, ''),
            email: email.trim().toLowerCase(),
            telefone: telefone ? telefone.trim().replace(/[<>]/g, '') : '',
            mensagem: mensagem.trim().replace(/[<>]/g, ''),
            maquina: maquina ? maquina.trim().replace(/[<>]/g, '') : ''
        };
        
        // Salvar em arquivo (opcional)
        await saveContactToFile(sanitizedData);
        
        // Enviar e-mails
        await sendEmail(sanitizedData);
        
        // Resposta de sucesso
        res.status(200).json({ 
            success: true, 
            message: 'Mensagem enviada com sucesso! Entraremos em contato em breve.' 
        });
        
    } catch (error) {
        console.error('Erro no servidor:', error);
        res.status(500).json({ 
            error: 'Erro interno no servidor. Tente novamente mais tarde.' 
        });
    }
});

// Rota para listar contatos (protegida - apenas para admin)
app.get('/api/contatos', async (req, res) => {
    // Em produção, adicione autenticação aqui!
    const authToken = req.headers['authorization'];
    
    // Token simples para exemplo (em produção use JWT)
    if (authToken !== 'Bearer admin123') {
        return res.status(401).json({ error: 'Não autorizado' });
    }
    
    try {
        const filePath = path.join(__dirname, 'contatos.json');
        const data = await fs.readFile(filePath, 'utf8');
        const contacts = JSON.parse(data);
        res.json(contacts);
    } catch (error) {
        res.status(404).json({ error: 'Nenhum contato encontrado' });
    }
});

// Rota de health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Servir o front-end para qualquer outra rota (SPA)
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Iniciar servidor
app.listen(PORT, () => {
    console.log(`🚀 Servidor rodando em http://localhost:${PORT}`);
    console.log(`📧 E-mail configurado para: ${process.env.ADMIN_EMAIL}`);
});