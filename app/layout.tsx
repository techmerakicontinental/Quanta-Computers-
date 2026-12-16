import type {Metadata} from 'next';import type{ReactNode}from'react';import './globals.css';import {Header,Footer} from '@/components/layout';
export const metadata:Metadata={title:{default:'Quanta Computures | Build Your Dream PC',template:'%s | Quanta Computures'},description:'Shop PC hardware or configure your next build with Quanta Computures.'};
export default function RootLayout({children}:{children:ReactNode}){return <html lang="en-IN"><body><Header/><main>{children}</main><Footer/></body></html>}
export const dynamic = "force-dynamic";
