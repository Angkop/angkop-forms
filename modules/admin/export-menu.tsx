'use client'

import { ChevronDownIcon, DownloadIcon, FileSpreadsheetIcon, FileTextIcon, TableIcon } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'

const FORMATS = [
  { format: 'pdf', label: 'Download PDF report', icon: FileTextIcon },
  { format: 'xlsx', label: 'Download Excel', icon: FileSpreadsheetIcon },
  { format: 'csv', label: 'Download CSV', icon: TableIcon }
]

/** Exports what the page is showing: the same group, and real or test responses. */
export const ExportMenu = ({ group, isTest }: { group: string; isTest: boolean }) => {
  const [hasNames, setHasNames] = useState(true)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button>
          <DownloadIcon />
          Export
          <ChevronDownIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-64'>
        <DropdownMenuCheckboxItem
          checked={hasNames}
          onCheckedChange={setHasNames}
          // Keeps the menu open, so the format can be chosen next.
          onSelect={(event) => event.preventDefault()}
        >
          Include names and emails
        </DropdownMenuCheckboxItem>
        <DropdownMenuSeparator />
        {FORMATS.map(({ format, label, icon: Icon }) => (
          <DropdownMenuItem key={format} asChild>
            <a
              href={`/admin/export?${new URLSearchParams({
                format,
                group,
                names: hasNames ? 'yes' : 'no',
                data: isTest ? 'test' : 'real'
              })}`}
              download
            >
              <Icon />
              {label}
            </a>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
