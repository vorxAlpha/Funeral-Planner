import './globals.css';
import Sidebar from '@/components/Sidebar';

export const metadata = {
  title: 'Family Coordination Hub',
  description: 'Shared funeral planning command center for families.'
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="bg-surface text-textMain antialiased">
        <div className="min-h-screen md:grid md:grid-cols-[280px_1fr]">
          <Sidebar />
          <main className="min-h-screen w-full p-4 md:p-8">{children}</main>
        </div>
      </body>
    </html>
  );
}
