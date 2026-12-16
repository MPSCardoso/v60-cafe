# V60 · Café

Cronômetro em português para preparar café no Hario V60. O número em destaque indica o **peso acumulado na balança**. Zere a balança com o café no filtro antes de iniciar e mantenha a tara entre os despejos.

Escolha o **Método de preparo** antes de iniciar. O app guarda a última seleção e mantém a dose e a proporção de cada método separadamente.

## V60 padrão

Use 15 g de café, 250 g de água a 93 °C e moagem média-fina. Escalde o filtro e descarte a água antes de colocar o café.

| Início | Etapa | Adicionar | Balança |
| --- | --- | ---: | ---: |
| 00:00 | Pré-infusão | 45 g | 45 g |
| 00:15 | Aguardar | — | 45 g |
| 00:40 | Segundo despejo | 105 g | 150 g |
| 01:10 | Pausa | — | 150 g |
| 01:20 | Terceiro despejo | 100 g | 250 g |
| 01:45 | Drenagem | — | 250 g |

Toque em **Concluir** quando a drenagem terminar. A referência é de 2min30s a 3min. O cronômetro continua após o último aviso.

Para outras receitas, escolha de 5 a 60 g de café e uma das seis proporções. A pré-infusão usa três vezes a dose. O segundo despejo leva a balança a 60% do total e o terceiro completa o restante. Os tempos permanecem iguais.

## Tetsu Kasuya 4:6

O perfil **Mais doce** segue a [receita de Kasuya publicada pela Hario](https://www.hario-europe.com/blogs/hario-community/v60-ambassadors-tetsu-kasuya). Comece com 20 g de café, moagem grossa e 300 g de água a 92 °C (1:15). Deixe a água quase escoar entre os despejos.

| Início | Etapa | Adicionar | Balança |
| --- | --- | ---: | ---: |
| 00:00 | Primeiro despejo | 50 g | 50 g |
| 00:45 | Segundo despejo | 70 g | 120 g |
| 01:30 | Terceiro despejo | 60 g | 180 g |
| 02:10 | Quarto despejo | 60 g | 240 g |
| 02:40 | Quinto despejo | 60 g | 300 g |
| 03:30 | Retirar o coador | — | 300 g |

O **Perfil da xícara** distribui os primeiros 40% da água entre dois despejos. Para 300 g de água, **Equilibrado** usa 60 g + 60 g, conforme a [receita básica da Philocoffea](https://philocoffea.com/pages/how-to-brew). **Mais ácido** inverte os volumes do perfil doce e usa 70 g + 50 g. Os 60% restantes são divididos em três despejos.

Ao alterar a dose ou a proporção, o app recalcula os pesos em gramas inteiras e mantém os horários de referência. Ao ouvir o aviso de 03:30, retire o coador e toque em **Concluir**.

## Executar localmente

O app usa HTML, CSS e JavaScript puros, sem compilação. Com Python 3 disponível, execute na pasta do projeto e abra [localhost](http://localhost:8000/).

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Abrir o HTML diretamente limita a instalação e o uso offline. Para testar em outro dispositivo, sirva o projeto por HTTPS.

## Instalar no Android e testar offline

1. Abra a URL HTTPS no Chrome, em uma aba normal com conexão. Aguarde o primeiro carregamento.
2. Toque em **Instalar aplicativo** quando disponível ou procure a opção de instalação em **⋮ → Adicionar à tela inicial**.
3. Abra pelo ícone, altere a dose e feche o app. Ative o modo avião com o Wi-Fi desligado e abra de novo.
4. Confira a dose salva e inicie um preparo. Teste pausar, continuar, concluir e reiniciar. Com o som ligado, confirme o primeiro alerta aos 15 segundos no V60 padrão ou aos 45 segundos no 4:6.

As preferências ficam no armazenamento local do navegador. Limpar os dados do site pode apagar preferências e cache. O preparo em andamento se perde ao recarregar. Som e tela ligada dependem do navegador e das permissões do aparelho. Mantenha o app visível durante o preparo.

## Manutenção e hospedagem

- `index.html` e `styles.css` definem a interface responsiva.
- `app.js` calcula a receita e controla o cronômetro, os alertas, as preferências e a instalação.
- `manifest.webmanifest` e os ícones PNG definem a aparência do app instalado.
- `sw.js` armazena os arquivos locais para uso offline. Ao alterar recursos, atualize a versão de `CACHE` e revise `ASSETS`. Feche as abas antigas e reabra com conexão para ativar a atualização.

Os caminhos relativos permitem hospedar em uma subpasta como `/v60-cafe/`. Para uma publicação autorizada no GitHub Pages, a origem é a branch `main`, pasta `/ (root)`. Verifique a visibilidade do site antes de habilitar o serviço.
