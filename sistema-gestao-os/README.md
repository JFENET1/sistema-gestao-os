# Sistema de Gestao de Chamados/OS

Sistema web completo de gestao empresarial e agendamento de chamados/servicos.
PWA (Progressive Web App) com bot de IA integrado ao WhatsApp Web.

## Funcionalidades

- Sistema web completo com login e niveis de acesso (Admin, Tecnico, Operador)
- PWA instalavel no celular com notificacoes push
- Cadastro de clientes e historico
- Chamados/OS com numeracao automatica e status
- Agendamento com calendario visual
- Calculo automatico de KM (ida e volta) com valor
- Bot WhatsApp com IA (OpenAI GPT-4o-mini) para atendimento automatico
- Agendamento via conversa no WhatsApp
- Notificacoes automaticas para admin
- Exportacao de chamados para WhatsApp
- Painel administrativo com controle total
- Deploy no Render + opcao de bot local no PC
- Relatorios e exportacao de dados
- Funciona offline (PWA cache)

## Tecnologias

**Backend:** Node.js, Express, Prisma ORM, PostgreSQL, Socket.io, JWT
**Frontend:** React.js, Tailwind CSS, React Calendar
**Bot:** whatsapp-web.js, Puppeteer, OpenAI API
**Infra:** Render (Web Service + PostgreSQL)

## Deploy no Render (Recomendado)

1. Crie uma conta em [render.com](https://render.com)
2. Fork este repositorio no GitHub
3. No Render, clique em **New > Blueprint**
4. Conecte seu repositorio GitHub
5. O Render vai ler o `render.yaml` e criar automaticamente:
   - Web Service (Node.js)
   - Banco PostgreSQL
6. Configure as variaveis de ambiente no painel:
   - `OPENAI_API_KEY` - Sua chave da OpenAI
   - `BOT_ENABLED` - `true` ou `false`
   - `NOTIFICATION_NUMBER` - Numero do admin (33988833198)
   - `EMPLOYEE_ADDRESS` - Endereco da empresa
   - `KM_VALUE` - Valor por KM
7. Clique em **Deploy**

## Rodar Localmente

### Requisitos
- Node.js 18+
- PostgreSQL (ou SQLite para testes)

### 1. Clone e instale dependencias
```bash
git clone <repo>
cd sistema-gestao-os

# Backend
cd backend
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev

# Frontend
cd ../frontend
npm install
```

### 2. Configure o .env (backend/.env)
```env
DATABASE_URL="postgresql://user:pass@localhost:5432/sistema_os"
JWT_SECRET="sua_chave_secreta"
OPENAI_API_KEY="sk-..."
BOT_ENABLED=true
NOTIFICATION_NUMBER=33988833198
EMPLOYEE_ADDRESS="Rua da Empresa, 123"
KM_VALUE=2.50
PORT=3001
```

### 3. Inicie
```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm start

# Terminal 3 - Bot (opcional)
cd backend
npm run bot
```

Acesse: http://localhost:3000

## Bot WhatsApp Local (PC)

O bot no Render (free tier) tem limitacoes. Recomendamos rodar localmente:

```bash
cd backend
npm run bot
```

1. Um QR Code sera exibido no terminal
2. Escaneie com seu WhatsApp (Configuracoes > Dispositivos vinculados)
3. A sessao sera salva em `./bot_session`
4. O bot se comunica com o backend via API REST

## Primeiro Acesso

Crie o primeiro usuario admin:
```bash
cd backend
node -e "
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function init() {
  const hash = await bcrypt.hash('admin123', 10);
  await prisma.user.create({
    data: { name: 'Admin', email: 'admin@os.com', password: hash, role: 'admin' }
  });
  console.log('Admin criado: admin@os.com / admin123');
}
init();
"
```

## Estrutura de Pastas

```
/
├── backend/
│   ├── src/
│   │   ├── server.js
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── middleware/
│   │   ├── bot/
│   │   │   └── whatsapp.js
│   │   └── utils/
│   ├── prisma/
│   │   └── schema.prisma
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.js
│   │   ├── pages/
│   │   ├── components/
│   │   ├── services/
│   │   └── context/
│   ├── public/
│   │   ├── manifest.json
│   │   └── sw.js
│   └── package.json
└── render.yaml
```

## Variaveis de Ambiente

| Variavel | Descricao | Obrigatorio |
|----------|-----------|-------------|
| DATABASE_URL | URL do PostgreSQL | Sim |
| JWT_SECRET | Chave secreta JWT | Sim |
| OPENAI_API_KEY | Chave API OpenAI | Sim (para bot) |
| BOT_ENABLED | Ativar/desativar bot | Nao (default: false) |
| NOTIFICATION_NUMBER | Numero WhatsApp admin | Sim |
| EMPLOYEE_ADDRESS | Endereco da empresa | Sim |
| KM_VALUE | Valor por KM rodado | Sim |
| PORT | Porta do servidor | Nao (default: 3001) |

## Licenca

MIT
