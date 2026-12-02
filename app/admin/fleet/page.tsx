import {isAdminSession} from '../../../server/admin-session';
import {getRuntimeEnv} from '../../../server/runtime-env';
import {redirect,notFound} from 'next/navigation';
import FleetCalendar from '../../components/FleetCalendar';
import './fleet.css';
export const metadata={title:'Fleet Calendar | Sea Dreams',robots:{index:false,follow:false}};
export const dynamic='force-dynamic';
export default async function FleetPage(){
  if(getRuntimeEnv().FLEET_DEVELOPMENT_ENABLED!=='1')notFound();
  if(!await isAdminSession())redirect('/admin');
  return <FleetCalendar/>;
}
