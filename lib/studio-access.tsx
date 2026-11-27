import type {ReactNode} from 'react';
import {connection} from 'next/server';
import {notFound} from 'next/navigation';

export default async function StudioAccess({children}:{children:ReactNode}){
  await connection();
  const hasSupabase=Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL&&process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  const localStudio=!process.env.VERCEL&&(
    process.env.NODE_ENV==='development'||process.env.WEDDING_LOCAL_STUDIO==='1'
  );
  if(!hasSupabase&&!localStudio)notFound();
  return children;
}
