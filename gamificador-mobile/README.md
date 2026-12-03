# Gamificador de Rotina Mobile v3.0

React Native + Expo SDK 58. API independente Node.js/Vercel, PostgreSQL (Neon), notificações locais e perfil EAS para APK. A v2 original continua separada. O servidor JSON anterior permanece em `server/` só para fallback local e testes de regressão; a API na nuvem fica em `backend-vercel/`.

## 1. Neon: banco de dados persistente

1. Entre em https://console.neon.tech/ e crie um projeto PostgreSQL.
2. Abra o SQL Editor do projeto e execute todo o conteúdo de `backend-vercel/schema.sql`. Verifique as tabelas `routine_users`, `routine_sessions` e `routine_tasks`.
3. Em Connect, copie a connection string **pooled**, com TLS (`sslmode=require` ou configuração TLS equivalente fornecida pelo Neon). Ela contém credenciais privadas; não a coloque no app, no README ou no GitHub.

O esquema armazena hashes de senha com salt (Scrypt), hashes de tokens com validade de 24 horas e tarefas vinculadas ao UUID do usuário. Consultas são parametrizadas e restringidas pelo proprietário. A unicidade do nome da tarefa por conta é garantida por constraint; atualização de check-in é atômica. Não há migração automática das contas/tarefas v2; use novas contas de demonstração. O banco não é exposto diretamente ao celular.

## 2. Vercel: publicar somente o backend

Pelo terminal do VS Code, na pasta `gamificador-mobile`:

```powershell
cd backend-vercel
npx vercel login
npx vercel link
npx vercel env add DATABASE_URL production
npx vercel --prod
```

Crie um projeto **novo**, não vincule ao site web antigo. Framework Other, raiz `.` (esta pasta), configurações do `vercel.json`. Cole a connection string privada quando solicitado no comando `env add`. Caso prefira a interface web: crie projeto com Root Directory apontando para `gamificador-mobile/backend-vercel` (ou `backend-vercel`, dependendo da raiz do repositório); em Settings > Environment Variables, adicione `DATABASE_URL` ao ambiente Production antes do deploy. Preserve a URL HTTPS de produção pública da API (não a de preview protegida). Não use autenticação de deployment que exija login Vercel dos usuários do app.

Teste `https://<dominio-real>/health` em um navegador: deve retornar `{"status":"ok"}`. Esta rota executa uma consulta ao banco, então valida também a conexão e a presença do esquema. Se falhar, consulte os logs da Vercel e as configurações do Neon. Nenhuma credencial do banco vai ao aplicativo. As rotas `/api/auth/*` e `/api/tasks/*` mantêm o contrato da v2.

## 3. Aplicativo no Expo Go

Volte à pasta `gamificador-mobile`:

```powershell
cd ..
Copy-Item .env.example .env
```

Edite `.env`: `EXPO_PUBLIC_API_URL=https://<dominio-real>` (sem `/health`, sem `/api`). Depois:

```powershell
npm install
npx expo install --fix
npx expo start --clear
```

No Expo Go compatível, escaneie o QR Code. Se a variável de ambiente não for reconhecida, confirme o endereço mostrado na tela Conexão e reinicie o Metro; como último recurso substitua o valor de `BASE_URL` em `src/lib/api.js` pela URL HTTPS real (não pelo IP local). O Expo Go ainda necessita do Metro durante o desenvolvimento; a API online não precisa do seu PC. Faça um novo cadastro, crie uma tarefa, confirme que a segunda conta não vê tarefas da primeira. Use senhas fictícias nos testes.

## 4. Notificações locais

- Na tela Minhas tarefas, abra **Lembretes**, toque em **Ativar lembretes** e autorize as notificações do aparelho.
- Toque em **Testar notificação em 10 segundos**, minimize o aplicativo e aguarde a notificação do sistema. O teste não depende de uma requisição HTTP.
- Crie uma tarefa com horário alguns minutos à frente. Selecione os dias da semana desejados; sem seleção, há lembrete diário (inclusive tarefas semanais/mensais; frequência define a meta, não os dias de aviso).
- O planejador agenda os próximos 14 dias, limitado aos 59 lembretes mais próximos (um slot extra para teste), respeita a hora local do aparelho e evita agendar dias já concluídos. Se a meta do período já estiver cumprida, pula o lembrete de hoje.
- Abrir/retomar o app e atualizar a lista renova o calendário. Criar, editar, marcar ou desfazer check-in, e excluir tarefas recalculam os agendamentos. Desativar lembretes ou realizar logout cancela os agendamentos da aplicação neste aparelho. O token fica no SecureStore; expira em 24 horas, após as quais pode ser necessário entrar novamente.
- O sistema operacional controla a entrega (permissões, modo Não Perturbe, bateria e horário). O horário pode não ser exato; não é requerido acesso especial a alarmes exatos. Não é push remoto: não usa Firebase, não precisa de cron Vercel e não sincroniza alterações em segundo plano entre aparelhos. Ao abrir novamente/atualizar, as mudanças do servidor são refletidas. Se o app não for aberto durante 14 dias, o calendário local não será renovado automaticamente. O usuário precisa permitir notificações em cada aparelho.

## 5. Gerar APK independente

Antes do build: altere também `eas.json`, perfil `preview`, `env.EXPO_PUBLIC_API_URL` para a mesma URL HTTPS de produção (o EAS não recebe `.env` ignorado pelo Git). Faça primeiro o teste real no Expo Go. `app.json` já contém os plugins de notificações e SecureStore; não é preciso liberar HTTP sem TLS na versão online.

```powershell
npx eas-cli@latest login
npx eas-cli@latest build:configure
npx eas-cli@latest build --platform android --profile preview
```

Se o assistente alterar `eas.json`, preserve `preview`, `distribution: internal`, `android.buildType: apk` e a URL pública. Aceite criar a keystore Android caso seja solicitado. Após uma compilação bem-sucedida, instale o APK pelo link gerado pelo EAS. Envie o mesmo APK ao grupo; com internet, cada pessoa acessará a API Vercel e seu próprio usuário, sem Expo Go, Metro ou PC ligado. Requer disponibilidade dos serviços. Build e publicação dependem das contas externas, não foram realizados neste pacote.

## 6. Testes

Na raiz do mobile: `npm test`. Executa os testes legados, planejamento de lembretes e integração HTTP da nova API usando um adaptador em memória, além de verificações de parâmetros SQL. O teste de integração PostgreSQL é pulado sem `DATABASE_URL`. Para realizá-lo de verdade (use banco de teste):

```powershell
cd backend-vercel
npm install
$env:DATABASE_URL = Read-Host 'Connection string do banco de teste'
npm test
Remove-Item Env:DATABASE_URL
```

O schema precisa existir antes. Não exponha a connection string. O teste cria duas contas fictícias e remove-as no caso de sucesso. Teste manualmente login, edição, exclusão, falha/recuperação, lembretes, permissão negada, alteração de horário, conclusão antes do aviso e APK em dois celulares usando redes diferentes.

## Limites

A API foi preparada para deploy mas precisa do banco e da Vercel configurados. O teste SQL real e a entrega nativa não foram executados no ambiente de geração. Não é uma auditoria de segurança completa: para produção implementar limitação de tentativas, recuperação de senha, política de retenção e monitoramento. A versão usa notificações locais com janela de agendamento, não push remoto.
