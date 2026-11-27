import Admin from '../../../../components/admin';
export default async function Page({params}:{params:Promise<{id:string}>}){return <Admin mode="edit" id={(await params).id}/>;}
