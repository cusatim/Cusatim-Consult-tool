"use client"

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Download, FileText, File, Code } from 'lucide-react'

interface ExportButtonProps {
  onExport: (format: 'pdf' | 'markdown' | 'json') => Promise<void>
  disabled?: boolean
  className?: string
}

export const ExportButton = ({ 
  onExport, 
  disabled = false, 
  className 
}: ExportButtonProps) => {
  const [isExporting, setIsExporting] = useState(false)
  const [currentFormat, setCurrentFormat] = useState<string | null>(null)

  const handleExport = async (format: 'pdf' | 'markdown' | 'json') => {
    if (isExporting) return

    setIsExporting(true)
    setCurrentFormat(format)

    try {
      await onExport(format)
    } catch (error) {
      console.error('Export failed:', error)
    } finally {
      setIsExporting(false)
      setCurrentFormat(null)
    }
  }

  const formatIcons = {
    pdf: FileText,
    markdown: File,
    json: Code
  }

  const formatLabels = {
    pdf: 'Export as PDF',
    markdown: 'Export as Markdown',
    json: 'Export as JSON'
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          disabled={disabled || isExporting}
          className={className}
        >
          <Download className="h-4 w-4 mr-2" />
          {isExporting ? `Exporting ${currentFormat?.toUpperCase()}...` : 'Export'}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {Object.entries(formatLabels).map(([format, label]) => {
          const Icon = formatIcons[format as keyof typeof formatIcons]
          const isCurrentlyExporting = isExporting && currentFormat === format
          
          return (
            <DropdownMenuItem
              key={format}
              onClick={() => handleExport(format as 'pdf' | 'markdown' | 'json')}
              disabled={isExporting}
              className="flex items-center gap-2"
            >
              <Icon className="h-4 w-4" />
              {isCurrentlyExporting ? `Exporting ${format.toUpperCase()}...` : label}
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}