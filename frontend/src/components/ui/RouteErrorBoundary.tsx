import { Component } from 'react'
import type { ReactNode } from 'react'
export class RouteErrorBoundary extends Component<{children:ReactNode},{failed:boolean}> {
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  render(){
    if(!this.state.failed)return this.props.children
    return <section className="route-recovery" role="alert"><h1>This page couldn’t open.</h1><p>A new version may be available, or the connection was interrupted. Reload to try again. Your saved cart will remain available.</p><button className="workspace-button" onClick={()=>window.location.reload()}>Reload page</button></section>
  }
}
