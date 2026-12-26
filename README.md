# StudySpace V4

Atualização do StudySpace V3, reutilizando o aplicativo React e os estilos V2 + V3. Interface responsiva com quatro temas.

## Começar no VS Code
Requer Node.js 20 ou mais recente. Abra a pasta que contém `package.json` no VS Code, abra o terminal e execute:
```bash
npm ci
npm run dev
```
Abra o endereço exibido pelo terminal. Para gerar a versão de produção:
```bash
npm run build
```
A saída fica em `dist/`. Não abra `index.html` como arquivo local: o app usa módulos e autenticação local com Web Crypto.

## Publicar a versão pronta no GitHub Pages (sem instalar nada)
A pasta `docs/` deste pacote já contém o site compilado. Extraia o ZIP e envie os arquivos e pastas do projeto para a raiz do seu repositório (não envie o ZIP fechado). No menu Settings → Pages, em Build and deployment, selecione Deploy from a branch, branch main e pasta /docs. Salve. Aguarde o link HTTPS do GitHub Pages. Caso o seu branch tenha outro nome, escolha-o em vez de main. Não é necessário criar workflow para esta opção.
Para atualizar após editar o código, execute npm run build e copie todos os arquivos de dist/ para docs/, substituindo os anteriores. O arquivo .nojekyll pode ser mantido. Se não conseguir enviar a pasta docs pelo iPad, peça ajuda ou envie os arquivos pelo computador.

## Usar Gemini
1. Entre no StudySpace e abra Configurações.
2. Obtenha uma chave no Google AI Studio: https://aistudio.google.com/apikey .
3. Cole a chave em Configurações → Inteligência artificial → Conectar e buscar modelos.
4. Escolha um modelo Gemini de texto/multimodal disponível na sua conta.
5. No Estúdio IA, selecione flashcards, quiz, resumo ou tutor. Informe tema, texto e/ou arquivos de referência. Escolha Gerar com Gemini, confira o conteúdo e salve.
6. Os cartões vão para Flashcards, questões para Quiz, e resumos/respostas do tutor para Anotações.

Cada arquivo de IA pode ter até 8 MB, e a seleção inteira até 12 MB. Imagens JPEG, PNG, WEBP, HEIC/HEIF, PDFs e áudios compatíveis com o modelo selecionado. A IA precisa de conexão à internet, chave válida e quota. A assinatura ChatGPT Plus não inclui créditos do Gemini. Modelos e quotas dependem de sua conta Google. O app não tem chave embutida, e a chave não fica no localStorage nem nos backups: por segurança, é necessário digitá-la novamente ao recarregar ou sair.

Documentação da API: https://ai.google.dev/api/generate-content e https://ai.google.dev/gemini-api/docs/api-key .

## Dados e instalação
- O app salva dados e temas no navegador por perfil, no mesmo endereço do site.
- Dados antigos V1/V2/V3 podem ser migrados ao iniciar a V4 no mesmo endereço e navegador. A versão anterior armazenava os materiais de todas as contas juntos; o primeiro perfil que abrir a V4 recebe esses dados. Faça backup antes de mudar de endereço/dispositivo.
- Exporte ou restaure um backup JSON em Configurações. A restauração substitui os materiais do perfil atual. A chave API e a senha não estão no backup.
- Senhas novas usam hash PBKDF2 com salt; senhas antigas são atualizadas após login bem-sucedido. Isso não substitui autenticação em servidor: quem controla o dispositivo pode acessar o armazenamento local. Não reutilize senhas.
- A IA chama os servidores do Google diretamente pelo navegador. Não envie dados sensíveis e não compartilhe a chave. Para transformar o projeto em serviço multiusuário público, use um backend para a autenticação e proteção da API.
- A versão compilada contém manifest, ícones e service worker. Abra em HTTPS para usar Adicionar à Tela de Início/Instalar aplicativo no navegador compatível. O app local pode funcionar offline após a primeira visita; geração de IA requer internet.
- Não há sincronização automática entre dispositivos.

## Verificação
Build de produção executado. Fluxos de cadastro, tarefas, calendário, flashcards, quiz com várias questões, notas, armazenamento, interface móvel e geração simulada com Gemini testados em Chromium. A integração com o serviço real depende de uma chave legítima e não foi testada com credenciais reais.
