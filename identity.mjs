import {login,logout,acceptInvite,getUser} from '@netlify/identity'
export async function signIn(email,password,token){
 if(token)await acceptInvite(token,password)
 else await login(email,password)
}
export async function headers(){await getUser();return {}}
export {logout}
export async function selfID(){return (await getUser())?.id}
