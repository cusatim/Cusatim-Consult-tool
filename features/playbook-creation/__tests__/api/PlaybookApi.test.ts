import { PlaybookApi } from '../../api/PlaybookApi'
import type { GeneratedPlaybook, Answer } from '../../types'

// Mock the playbook generator service
jest.mock('../../services/playbook-generator', () => ({
  generatePlaybook: jest.fn()
}))

// Mock data for testing
const mockAnswers: Record<string, Answer> = {
  'business-type': { questionId: 'business-type', value: 'Technology', type: 'single-choice' },
  'team-size': { questionId: 'team-size', value: 50, type: 'number' }
}

const mockGeneratedPlaybook: GeneratedPlaybook = {
  id: 'test-playbook-id',
  title: 'Test Playbook',
  sections: [
    {
      id: 'section-1',
      title: 'Introduction',
      content: 'This is the introduction section',
      subsections: [
        {
          id: 'subsection-1',
          title: 'Overview',
          content: 'Overview content'
        }
      ]
    }
  ],
  answers: mockAnswers,
  createdAt: new Date(),
  metadata: {
    version: '1.0',
    generatedBy: 'Test System'
  }
}

describe('PlaybookApi', () => {
  beforeEach(() => {
    // Clear localStorage mock before each test
    localStorage.clear()
    jest.clearAllMocks()
  })

  describe('generatePlaybook', () => {
    it('should generate a playbook using the generator service', async () => {
      const { generatePlaybook } = require('../../services/playbook-generator')
      generatePlaybook.mockResolvedValue(mockGeneratedPlaybook)

      const result = await PlaybookApi.generatePlaybook(mockAnswers)

      expect(generatePlaybook).toHaveBeenCalledWith(mockAnswers)
      expect(result).toEqual(mockGeneratedPlaybook)
    })
  })

  describe('savePlaybook', () => {
    it('should save playbook to localStorage and return id', async () => {
      const result = await PlaybookApi.savePlaybook(mockGeneratedPlaybook)

      expect(result).toMatchObject({
        id: expect.stringMatching(/^playbook_\d+$/)
      })
      expect(localStorage.setItem).toHaveBeenCalledWith(
        expect.stringMatching(/^playbook_playbook_\d+$/),
        JSON.stringify(mockGeneratedPlaybook)
      )
    })
  })

  describe('getPlaybook', () => {
    it('should return playbook from localStorage', async () => {
      localStorage.getItem = jest.fn().mockReturnValue(JSON.stringify(mockGeneratedPlaybook))

      const result = await PlaybookApi.getPlaybook('test-id')

      expect(result).toEqual(mockGeneratedPlaybook)
      expect(localStorage.getItem).toHaveBeenCalledWith('playbook_test-id')
    })

    it('should return null for non-existent playbook', async () => {
      localStorage.getItem = jest.fn().mockReturnValue(null)

      const result = await PlaybookApi.getPlaybook('non-existent')

      expect(result).toBeNull()
    })
  })

  describe('getAllPlaybooks', () => {
    it('should return empty array when no playbooks exist', async () => {
      localStorage.length = 0
      localStorage.key = jest.fn().mockReturnValue(null)

      const result = await PlaybookApi.getAllPlaybooks()

      expect(result).toEqual([])
    })

    it('should return all playbooks from localStorage', async () => {
      // Mock localStorage with playbook keys
      localStorage.length = 3
      localStorage.key = jest.fn()
        .mockReturnValueOnce('playbook_1')
        .mockReturnValueOnce('other_key')
        .mockReturnValueOnce('playbook_2')
      
      localStorage.getItem = jest.fn()
        .mockImplementation((key) => {
          if (key === 'playbook_1') return JSON.stringify({ ...mockGeneratedPlaybook, id: '1' })
          if (key === 'playbook_2') return JSON.stringify({ ...mockGeneratedPlaybook, id: '2' })
          return null
        })

      const result = await PlaybookApi.getAllPlaybooks()

      expect(result).toHaveLength(2)
      expect(result[0]).toMatchObject({ ...mockGeneratedPlaybook, id: '1' })
      expect(result[1]).toMatchObject({ ...mockGeneratedPlaybook, id: '2' })
    })

    it('should handle corrupted playbook data gracefully', async () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation()

      localStorage.length = 1
      localStorage.key = jest.fn().mockReturnValue('playbook_corrupted')
      localStorage.getItem = jest.fn().mockReturnValue('invalid json')

      const result = await PlaybookApi.getAllPlaybooks()

      expect(result).toEqual([])
      expect(consoleSpy).toHaveBeenCalledWith(
        'Failed to parse playbook with key playbook_corrupted:',
        expect.any(Error)
      )

      consoleSpy.mockRestore()
    })
  })

  describe('updatePlaybook', () => {
    it('should update existing playbook', async () => {
      localStorage.getItem = jest.fn().mockReturnValue(JSON.stringify(mockGeneratedPlaybook))

      const updates = { title: 'Updated Title' }
      const result = await PlaybookApi.updatePlaybook('test-id', updates)

      expect(result).toMatchObject({
        ...mockGeneratedPlaybook,
        title: 'Updated Title'
      })
      expect(localStorage.setItem).toHaveBeenCalledWith(
        'playbook_test-id',
        JSON.stringify(result)
      )
    })

    it('should throw error for non-existent playbook', async () => {
      localStorage.getItem = jest.fn().mockReturnValue(null)

      await expect(
        PlaybookApi.updatePlaybook('non-existent', { title: 'New Title' })
      ).rejects.toThrow('Playbook with id non-existent not found')
    })
  })

  describe('deletePlaybook', () => {
    it('should delete existing playbook', async () => {
      localStorage.getItem = jest.fn().mockReturnValue(JSON.stringify(mockGeneratedPlaybook))

      await PlaybookApi.deletePlaybook('test-id')

      expect(localStorage.removeItem).toHaveBeenCalledWith('playbook_test-id')
    })

    it('should throw error for non-existent playbook', async () => {
      localStorage.getItem = jest.fn().mockReturnValue(null)

      await expect(
        PlaybookApi.deletePlaybook('non-existent')
      ).rejects.toThrow('Playbook with id non-existent not found')
    })
  })

  describe('exportPlaybook', () => {
    it('should export playbook as markdown', async () => {
      const result = await PlaybookApi.exportPlaybook(mockGeneratedPlaybook, 'markdown')

      expect(result).toBeInstanceOf(Blob)
      expect(result.type).toBe('text/markdown')
      
      // Test the markdown content
      const text = await result.text()
      expect(text).toContain('# Test Playbook')
      expect(text).toContain('## Introduction')
      expect(text).toContain('### Overview')
    })

    it('should throw error for PDF export (not implemented)', async () => {
      await expect(
        PlaybookApi.exportPlaybook(mockGeneratedPlaybook, 'pdf')
      ).rejects.toThrow('PDF export not implemented')
    })
  })

  describe('convertToMarkdown (private method)', () => {
    it('should convert playbook to markdown format', async () => {
      // Test the markdown conversion indirectly through export
      const blob = await PlaybookApi.exportPlaybook(mockGeneratedPlaybook, 'markdown')
      const markdown = await blob.text()

      expect(markdown).toBe(
        '# Test Playbook\\n\\n## Introduction\\n\\nThis is the introduction section\\n\\n### Overview\\n\\nOverview content\\n\\n'
      )
    })
  })
})