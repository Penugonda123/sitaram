import View from '../../../components/view';
export default async function Page({params}:{params:Promise<{id:string}>}){
  return <View segment={(await params).id} preview/>;
}
