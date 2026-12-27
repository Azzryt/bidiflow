# BidiFlow with Vercel AI SDK

Use `useChat` to send chat messages and `BidiMarkdown` to render streamed assistant text. This standalone Next.js App Router demo returns two fixed Persian text chunks from `/api/chat` and requires no provider or API key.

## Set up the demo

Run the following PowerShell commands from your BidiFlow checkout. Build and pack the local workspaces so the demo can install both packages from tarballs.

```powershell
npm install
npm run build --workspace @bidiflow/core
npm run build --workspace @bidiflow/react

$demo = Join-Path ([System.IO.Path]::GetTempPath()) ('bidiflow-chat-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $demo | Out-Null
npm pack ./packages/core --pack-destination $demo
npm pack ./packages/react --pack-destination $demo

Set-Location $demo
npm init --yes
npm install next@15.5.31 react@18.3.1 react-dom@18.3.1 ai@6.0.354 @ai-sdk/react@3.0.357 ./bidiflow-core-0.1.0.tgz ./bidiflow-react-0.1.0.tgz
npm install --save-dev typescript@5.9.3 @types/react@18.3.33 @types/node@20.19.43
New-Item -ItemType Directory -Path app/api/chat | Out-Null
```

## Add the App Router files

### `app/layout.tsx`

```tsx
import type {ReactNode} from 'react';

export default function RootLayout({children}: {children: ReactNode}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
```

### `app/page.tsx`

```tsx
'use client';

import {useChat} from '@ai-sdk/react';
import {BidiMarkdown} from '@bidiflow/react';
import {useState} from 'react';

export default function Page() {
  const {messages, sendMessage, status, error} = useChat();
  const [input, setInput] = useState('');
  return (
    <main>
      <h1>BidiFlow chat</h1>
      {messages.map(message => {
        const text = message.parts
          .filter(part => part.type === 'text')
          .map(part => part.text)
          .join('');
        return message.role === 'assistant'
          ? <BidiMarkdown key={message.id} content={text} />
          : <p key={message.id} dir="auto">{text}</p>;
      })}
      <form onSubmit={event => {
        event.preventDefault();
        const text = input.trim();
        if (!text || status !== 'ready') return;
        setInput('');
        void sendMessage({text});
      }}>
        <label htmlFor="chat-input">Message</label>
        <input id="chat-input" value={input} onChange={event => setInput(event.target.value)} />
        <button type="submit" disabled={status !== 'ready'}>Send</button>
      </form>
      {error && <p role="alert">{error.message}</p>}
    </main>
  );
}
```

### `app/api/chat/route.ts`

```ts
import {createUIMessageStream, createUIMessageStreamResponse} from 'ai';

export function POST() {
  return createUIMessageStreamResponse({
    stream: createUIMessageStream({
      async execute({writer}) {
        writer.write({type: 'start'});
        writer.write({type: 'text-start', id: 'reply'});
        writer.write({type: 'text-delta', id: 'reply', delta: 'برای شروع، '});
        await new Promise(resolve => setTimeout(resolve, 750));
        writer.write({type: 'text-delta', id: 'reply', delta: 'دستور `npm install` را اجرا کنید.'});
        writer.write({type: 'text-end', id: 'reply'});
        writer.write({type: 'finish'});
      }
    })
  });
}
```

## Run the chat

```powershell
npm exec -- next build
npm exec -- next start --hostname 127.0.0.1
```

Open `http://127.0.0.1:3000` and send any message. The reply starts in Persian and then adds an inline `npm install` command that reads left to right. The default `useChat` transport posts to `/api/chat`. The client joins the text parts of each message before passing the assistant text to `BidiMarkdown`.

[AI SDK chatbot guide](https://ai-sdk.dev/docs/ai-sdk-ui/chatbot) · [Next.js 15 Route Handlers](https://nextjs.org/docs/15/app/api-reference/file-conventions/route)
