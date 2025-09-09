import { gql } from '@apollo/client'

export const EXPORT_DOCUMENT = gql`
  mutation ExportDocument($id: ID!, $format: ExportFormat!) {
    exportDocument(id: $id, format: $format) {
      fileUrl
      filename
      format
      expiresAt
    }
  }
`

export const EXPORT_WORKSTREAM = gql`
  mutation ExportWorkstream($id: ID!, $format: ExportFormat!) {
    exportWorkstream(id: $id, format: $format) {
      fileUrl
      filename
      format
      expiresAt
    }
  }
`

