import {useWallet} from "@txnlab/use-wallet-react";
import { useEffect, useState} from "react";
import type {Wrapper} from "@/hooks/types.ts";
import { useStoreMeta } from "@/hooks/use-store-meta.tsx";
export function useLoading() {
  const [isLoading, setIsLoading] = useState(true)

  const manager = useWallet();
  const meta = useStoreMeta()

  useEffect(()=>{
    if(manager.isReady && meta.status !== 'loading'){
      setIsLoading(false)
    } else {
      setIsLoading(true)
    }
  }, [manager.isReady, meta.status])
  return isLoading
}

export function withLoading<TProps>(Component: any){
  return (props: TProps)=>{
    const isLoading = useLoading()
    return (<Component isLoading={isLoading} {...props} />)
  }
}
