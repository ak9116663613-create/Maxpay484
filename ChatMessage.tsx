import ReactMarkdown from 'react-markdown';

export function ChatMessage({ msg, isUser }: { msg: any; isUser: boolean }) {
  return (
    <div className={`p-3 rounded-[20px] max-w-[80%] ${isUser ? 'bg-brand-primary text-white rounded-br-sm shadow-[0_4px_10px_rgba(108,93,211,0.2)]' : 'glass-card text-slate-700 rounded-bl-sm'} font-medium text-[13px] leading-relaxed`}>
      {msg.imageUrl && (
        <div className="mb-2">
          <img src={msg.imageUrl} alt="Uploaded" className="rounded-lg max-w-full" referrerPolicy="no-referrer" />
        </div>
      )}
      <div className="markdown-body">
        <ReactMarkdown>{msg.text}</ReactMarkdown>
      </div>
    </div>
  );
}
