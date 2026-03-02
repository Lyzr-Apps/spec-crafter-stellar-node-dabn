'use client'

import { useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { HiOutlineMagnifyingGlass, HiOutlineDocumentDuplicate, HiOutlineTrash, HiOutlineArrowPath, HiOutlineDocumentText } from 'react-icons/hi2'

interface Specification {
  title: string
  overview: string
  user_stories: Array<{ persona: string; story: string; priority: string }>
  acceptance_criteria: Array<{ criterion: string; edge_cases: string[] }>
  design_ux_requirements: string[]
  technical_notes: string[]
  dependencies: string[]
}

interface SpecHistoryItem {
  id: string
  title: string
  createdAt: string
  updatedAt: string
  status: 'draft' | 'published'
  version: string
  specification: Specification
}

interface SpecHistoryProps {
  history: SpecHistoryItem[]
  onLoadSpec: (spec: SpecHistoryItem) => void
  onDuplicate: (spec: SpecHistoryItem) => void
  onDelete: (id: string) => void
  onRepublish: (spec: SpecHistoryItem) => void
}

type FilterStatus = 'all' | 'draft' | 'published'

export default function SpecHistorySection({ history, onLoadSpec, onDuplicate, onDelete, onRepublish }: SpecHistoryProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all')

  const filtered = history.filter((item) => {
    const matchesSearch = !searchQuery || (item.title ?? '').toLowerCase().includes(searchQuery.toLowerCase())
    const matchesStatus = filterStatus === 'all' || item.status === filterStatus
    return matchesSearch && matchesStatus
  })

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '--'
    try {
      return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    } catch {
      return dateStr
    }
  }

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6">
      <div className="mb-2">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">Spec History</h2>
        <p className="text-sm text-muted-foreground mt-1">Browse and manage your generated specifications</p>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <HiOutlineMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search specs by title..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-9 text-sm"
          />
        </div>
        <div className="flex items-center gap-1 bg-muted/50 rounded-xl p-1">
          {(['all', 'draft', 'published'] as FilterStatus[]).map((status) => (
            <button
              key={status}
              onClick={() => setFilterStatus(status)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-all duration-200 ${filterStatus === status ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card className="bg-card/75 backdrop-blur-[16px] border-border/60 shadow-md">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center mb-4">
              <HiOutlineDocumentText className="h-6 w-6 text-muted-foreground" />
            </div>
            <h3 className="text-sm font-semibold text-foreground mb-1">
              {history.length === 0 ? 'No specifications yet' : 'No matches found'}
            </h3>
            <p className="text-xs text-muted-foreground">
              {history.length === 0 ? 'Create your first spec from the Workspace' : 'Try adjusting your search or filters'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <ScrollArea className="h-[calc(100vh-260px)]">
          <div className="space-y-3">
            {filtered.map((item) => (
              <Card
                key={item.id}
                className="bg-card/75 backdrop-blur-[16px] border-border/60 shadow-md hover:shadow-lg transition-all duration-200 cursor-pointer group"
                onClick={() => onLoadSpec(item)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-sm font-semibold text-foreground truncate">{item.title || 'Untitled Spec'}</h3>
                        <Badge
                          variant="secondary"
                          className={`text-[10px] px-1.5 py-0 flex-shrink-0 ${item.status === 'published' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-muted text-muted-foreground'}`}
                        >
                          {item.status}
                        </Badge>
                        {item.version && (
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0 flex-shrink-0">{item.version}</Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2">{item.specification?.overview || 'No overview available'}</p>
                      <div className="flex items-center gap-4 mt-2 text-[11px] text-muted-foreground">
                        <span>Created: {formatDate(item.createdAt)}</span>
                        <span>Updated: {formatDate(item.updatedAt)}</span>
                        <span>{Array.isArray(item.specification?.user_stories) ? item.specification.user_stories.length : 0} stories</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0"
                        onClick={(e) => { e.stopPropagation(); onDuplicate(item); }}
                        title="Duplicate"
                      >
                        <HiOutlineDocumentDuplicate className="h-4 w-4" />
                      </Button>
                      {item.status === 'draft' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0"
                          onClick={(e) => { e.stopPropagation(); onRepublish(item); }}
                          title="Publish"
                        >
                          <HiOutlineArrowPath className="h-4 w-4" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                        onClick={(e) => { e.stopPropagation(); onDelete(item.id); }}
                        title="Delete"
                      >
                        <HiOutlineTrash className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </ScrollArea>
      )}
    </div>
  )
}
