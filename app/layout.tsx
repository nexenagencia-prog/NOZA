import './globals.css';
import './logo.css';
import './mobile.css';
import './tablet.css';
import type { Metadata } from 'next';
import AccountBoundary from './AccountBoundary';
import GlobalFloatingTools from './GlobalFloatingTools';

export const metadata: Metadata = {
  title: 'NOZA — Videoconferência de alta performance',
  description: 'Converse, evolua e alcance resultados em cada reunião.'
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" data-noza-layout="fixed-sidebar">
      <body>
        <AccountBoundary tools={<GlobalFloatingTools />}>{children}</AccountBoundary>
      </body>
    </html>
  );
}
