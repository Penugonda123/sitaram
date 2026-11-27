import View from '../../../components/view';
export default async function Page({params}:{params:Promise<{slug:string}>}){
  return <View segment={(await params).slug}/>;
}
