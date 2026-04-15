import { useState } from 'react';
import api from '../services/api';
import { useStudy } from '../context/StudyContext';

export const useDocumentUpload = () => {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const { fetchDocuments } = useStudy();

  const uploadDocument = async (file, courseId) => {
    setUploading(true);
    setError(null);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('course_id', courseId);
    try {
      const response = await api.post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      await fetchDocuments();
      return response.data;
    } catch (err) {
      const errorMsg = err.response?.data?.detail || 'Upload failed';
      setError(errorMsg);
      throw err;
    } finally {
      setUploading(false);
    }
  };

  const processDocument = async (docId) => {
    setError(null);
    try {
      const response = await api.post(`/documents/${docId}/process`);
      await fetchDocuments();
      return response.data;
    } catch (err) {
      const errorMsg = err.response?.data?.detail || 'Processing failed';
      setError(errorMsg);
      throw err;
    }
  };

  const deleteDocument = async (docId) => {
    setError(null);
    try {
      await api.delete(`/documents/${docId}`);
      await fetchDocuments();
    } catch (err) {
      const errorMsg = err.response?.data?.detail || 'Delete failed';
      setError(errorMsg);
      throw err;
    }
  };

  return { uploadDocument, processDocument, deleteDocument, uploading, error };
};