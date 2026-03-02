'use client'

import { cn } from '@/lib/utils'
import { HiOutlineDocumentText, HiOutlineCog6Tooth, HiOutlineClockRewind, HiOutlineCommandLine } from 'react-icons/hi2'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'

export type ActiveView = 'workspace' | 'review' | 'history' | 'settings'

interface SidebarProps {
  activeView: ActiveView
  onViewChange: (view: ActiveView) => void
  hasSpec: boolean
  agentStatus: {
    activeAgentId: string | null
    agents: Array<{ id: string; name: string; purpose: string }>
  }
}

const NAV_ITEMS: Array<{ view: ActiveView; label: string; icon: React.ReactNode }> = [
  { view: 'workspace', label: 'Workspace', icon: <HiOutlineCommandLine className="h-5 w-5" /> },
  { view: 'history', label: 'Spec History', icon: <HiOutlineClockRewind className="h-5 w-5" /> },
  { view: 'settings', label: 'Settings', icon: <HiOutlineCog6Tooth className="h-5 w-5" /> },
]

export default function Sidebar({ activeView, onViewChange, hasSpec, agentStatus }: SidebarProps) {
  return (
    <div className="flex flex-col h-full w-64 bg-card/75 backdrop-blur-[16px] border-r border-border/60">
      <div className="p-6">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-primary text-primary-foreground">
            <HiOutlineDocumentText className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-semibold tracking-tight text-foreground">SpecCraft AI</h1>
            <p className="text-xs text-muted-foreground">Spec Generator</p>
          </div>
        </div>
      </div>

      <Separator className="mx-4 w-auto" />

      <nav className="flex-1 px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.view}
            onClick={() => onViewChange(item.view)}
            className={cn(
              "flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200",
              activeView === item.view
                ? "bg-primary text-primary-foreground shadow-md"
                : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            )}
          >
            {item.icon}
            {item.label}
          </button>
        ))}

        {hasSpec && (
          <button
            onClick={() => onViewChange('review')}
            className={cn(
              "flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200",
              activeView === 'review'
                ? "bg-primary text-primary-foreground shadow-md"
                : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            )}
          >
            <HiOutlineDocumentText className="h-5 w-5" />
            Review & Publish
          </button>
        )}
      </nav>

      <div className="px-4 pb-4">
        <div className="rounded-xl bg-muted/50 p-3 space-y-2">
          <p className="text-xs font-semibold text-foreground tracking-wide uppercase">Agents</p>
          {agentStatus.agents.map((agent) => (
            <div key={agent.id} className="flex items-center gap-2">
              <div className={cn(
                "w-2 h-2 rounded-full flex-shrink-0 transition-colors duration-300",
                agentStatus.activeAgentId === agent.id ? "bg-green-500 shadow-sm shadow-green-500/50" : "bg-border"
              )} />
              <span className="text-xs text-muted-foreground truncate">{agent.name}</span>
              {agentStatus.activeAgentId === agent.id && (
                <Badge variant="secondary" className="text-[10px] px-1.5 py-0 ml-auto">Active</Badge>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
