import { gql } from '@apollo/client'

export const GET_DOCUMENTS = gql`
  query GetDocuments($filter: DocumentFilter) {
    documents(filter: $filter) {
      id
      title
      type
      status
      progress
      owner {
        id
        name
        email
      }
      collaborators {
        id
        name
        email
      }
      tags
      createdAt
      updatedAt
    }
  }
`

export const GET_DOCUMENT = gql`
  query GetDocument($id: ID!) {
    document(id: $id) {
      id
      title
      type
      status
      content
      progress
      owner {
        id
        name
        email
      }
      collaborators {
        id
        name
        email
      }
      organization {
        id
        name
      }
      versions {
        id
        version
        changes
        createdBy {
          name
        }
        createdAt
      }
      tags
      createdAt
      updatedAt
    }
  }
`

export const CREATE_DOCUMENT = gql`
  mutation CreateDocument($input: CreateDocumentInput!) {
    createDocument(input: $input) {
      id
      title
      type
      status
      owner {
        id
        name
        email
      }
      createdAt
    }
  }
`

export const UPDATE_DOCUMENT = gql`
  mutation UpdateDocument($id: ID!, $input: UpdateDocumentInput!) {
    updateDocument(id: $id, input: $input) {
      id
      title
      content
      status
      progress
      updatedAt
    }
  }
`

export const DELETE_DOCUMENT = gql`
  mutation DeleteDocument($id: ID!) {
    deleteDocument(id: $id)
  }
`

export const DUPLICATE_DOCUMENT = gql`
  mutation DuplicateDocument($id: ID!) {
    duplicateDocument(id: $id) {
      id
      title
      type
      status
      owner {
        id
        name
        email
      }
      createdAt
    }
  }
`