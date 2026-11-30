import './style.css';
export const metadata = {title:'Pelli Patram',description:'An interactive wedding invitation rooted in tradition.'};
export default function Layout({children}:{children:React.ReactNode}) {
  return <html lang="en"><body>{children}</body></html>;
}
