'use client';

import dynamic from 'next/dynamic';

const App = dynamic(() => import('../../src/App'), {
  ssr: false,
  loading: () => (
    <div className="min-h-screen bg-[#0B1220] flex items-center justify-center text-slate-400 font-mono text-sm">
      <div className="flex items-center space-x-3">
        <div className="w-5 h-5 border-2 border-[#FF9F1C] border-t-transparent rounded-full animate-spin" />
        <span>Đang khởi động SONNESTRA...</span>
      </div>
    </div>
  ),
});

export default function Page() {
  return <App />;
}
