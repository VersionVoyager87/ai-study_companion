import React, { useState, useCallback, useMemo } from 'react';
import { useDocumentUpload } from '../hooks/useDocumentUpload';
import { useStudy } from '../context/StudyContext';
import { useAuth } from '../hooks/useAuth';
import toast from 'react-hot-toast';
import { 
  Upload, 
  FileText, 
  X, 
  Loader2, 
  CheckCircle2, 
  AlertCircle,
  BookOpen,
  Sparkles,
  Trash2,
  ChevronDown,
  File,
  Zap,
  Brain,
  Clock
} from 'lucide-react';

const DocumentUpload = () => {
  const [file, setFile] = useState(null);
  const [courseId, setCourseId] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [expandedDoc, setExpandedDoc] = useState(null);
  const [processingDocId, setProcessingDocId] = useState(null);
  const [deletingDocId, setDeletingDocId] = useState(null);
  const { uploadDocument, deleteDocument, processDocument, uploading, error } = useDocumentUpload();
  const { courses, documents,  loading: coursesLoading } = useStudy();
  const { user } = useAuth();

  const hasCourses = useMemo(() => courses && courses.length > 0, [courses]);

  const handleDrag = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      const validTypes = ['.pdf', '.doc', '.docx', '.txt', '.ppt', '.pptx'];
      const fileExt = '.' + droppedFile.name.split('.').pop()?.toLowerCase();
      if (!validTypes.includes(fileExt)) {
        toast.error('Please upload a valid document (PDF, DOC, DOCX, TXT, PPT, PPTX)');
        return;
      }
      if (droppedFile.size > 10 * 1024 * 1024) {
        toast.error('File size must be less than 10MB');
        return;
      }
      setFile(droppedFile);
    }
  }, []);

  const handleFileSelect = (e) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      const validTypes = ['.pdf', '.doc', '.docx', '.txt', '.ppt', '.pptx'];
      const fileExt = '.' + selectedFile.name.split('.').pop()?.toLowerCase();
      if (!validTypes.includes(fileExt)) {
        toast.error('Please upload a valid document (PDF, DOC, DOCX, TXT, PPT, PPTX)');
        e.target.value = '';
        return;
      }
      if (selectedFile.size > 10 * 1024 * 1024) {
        toast.error('File size must be less than 10MB');
        e.target.value = '';
        return;
      }
      setFile(selectedFile);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file || !courseId) {
      toast.error('Please select a course and a file');
      return;
    }
    
    try {
      await uploadDocument(file, parseInt(courseId));
      setFile(null);
      setCourseId('');
      toast.success('Document uploaded successfully!');
    } catch (err) {
      console.error('Upload error:', err);
    }
  };

  const handleProcessDocument = async (docId) => {
    setProcessingDocId(docId);
    try {
      await processDocument(docId);
      toast.success('AI processing complete! Summary and keywords generated.');
    } catch (err) {
      const errorMsg = err.response?.data?.detail || 'Failed to process document with AI';
      toast.error(errorMsg);
      console.error('Processing error:', err);
    } finally {
      setProcessingDocId(null);
    }
  };

  const handleDelete = async (docId) => {
    if (window.confirm('Are you sure you want to delete this document? This action cannot be undone.')) {
      setDeletingDocId(docId);
      try {
        await deleteDocument(docId);
        toast.success('Document deleted successfully');
        if (expandedDoc === docId) setExpandedDoc(null);
      } catch (err) {
        toast.error('Failed to delete document');
        console.error('Delete error:', err);
      } finally {
        setDeletingDocId(null);
      }
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes || bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (filename) => {
    const ext = filename.split('.').pop()?.toLowerCase();
    if (ext === 'pdf') return 'ðŸ“„';
    if (ext === 'doc' || ext === 'docx') return 'ðŸ“';
    if (ext === 'txt') return 'ðŸ“ƒ';
    if (ext === 'ppt' || ext === 'pptx') return 'ðŸ“Š';
    return 'ðŸ“';
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Unknown date';
    const date = new Date(dateString);
    const now = new Date();
    const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString();
  };

  const processedCount = documents.filter(d => d.summary).length;
  const unprocessedCount = documents.filter(d => !d.summary).length;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Documents</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          Upload course materials. After upload, click the âš¡ button to generate AI summaries and key concepts.
        </p>
        {user && (
          <div className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            <span className="font-medium">Learning style:</span> {user.learning_style || 'reading'}
          </div>
        )}
      </div>

      {documents.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-3 shadow">
            <div className="flex items-center justify-between">
              <FileText className="w-4 h-4 text-blue-500" />
              <span className="text-xs text-gray-500">Total</span>
            </div>
            <p className="text-xl font-bold mt-1">{documents.length}</p>
            <p className="text-xs text-gray-500">documents</p>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg p-3 shadow">
            <div className="flex items-center justify-between">
              <CheckCircle2 className="w-4 h-4 text-green-500" />
              <span className="text-xs text-gray-500">Processed</span>
            </div>
            <p className="text-xl font-bold mt-1">{processedCount}</p>
            <p className="text-xs text-gray-500">with AI</p>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg p-3 shadow">
            <div className="flex items-center justify-between">
              <AlertCircle className="w-4 h-4 text-yellow-500" />
              <span className="text-xs text-gray-500">Pending</span>
            </div>
            <p className="text-xl font-bold mt-1">{unprocessedCount}</p>
            <p className="text-xs text-gray-500">awaiting AI</p>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg p-3 shadow">
            <div className="flex items-center justify-between">
              <Brain className="w-4 h-4 text-purple-500" />
              <span className="text-xs text-gray-500">AI Ready</span>
            </div>
            <p className="text-xl font-bold mt-1">{unprocessedCount}</p>
            <p className="text-xs text-gray-500">click to process</p>
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-2">
            <Upload className="w-5 h-5 text-blue-500" />
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Upload Document
            </h2>
          </div>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Select Course
            </label>
            <div className="relative">
              <select
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                className="w-full appearance-none bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2.5 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
                disabled={!hasCourses}
              >
                <option value="">Choose a course...</option>
                {courses.map(course => (
                  <option key={course.id} value={course.id}>
                    {course.name} {course.code ? `(${course.code})` : ''}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            </div>
            {!hasCourses && !coursesLoading && (
              <p className="text-sm text-amber-600 dark:text-amber-400 mt-2 flex items-center">
                <AlertCircle className="w-4 h-4 mr-1" />
                No courses found. Please add a course first.
              </p>
            )}
          </div>

          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-all duration-200 ${
              dragActive
                ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500'
            }`}
          >
            <input
              type="file"
              id="file-upload"
              onChange={handleFileSelect}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              accept=".pdf,.doc,.docx,.txt,.ppt,.pptx"
            />
            <div className="space-y-3">
              <div className="flex justify-center">
                {file ? (
                  <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center animate-pulse">
                    <FileText className="w-8 h-8 text-green-600 dark:text-green-400" />
                  </div>
                ) : (
                  <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                    <Upload className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                  </div>
                )}
              </div>
              {file ? (
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{file.name}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {formatFileSize(file.size)}
                  </p>
                  <button
                    type="button"
                    onClick={() => setFile(null)}
                    className="mt-2 text-sm text-red-500 hover:text-red-600 flex items-center justify-center space-x-1"
                  >
                    <X className="w-3 h-3" />
                    <span>Remove file</span>
                  </button>
                </div>
              ) : (
                <div>
                  <p className="text-gray-600 dark:text-gray-400">
                    Drag and drop your file here, or click to browse
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                    Supports PDF, DOC, DOCX, TXT, PPT, PPTX (Max 10MB)
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={uploading || !file || !courseId || !hasCourses}
              className="inline-flex items-center px-6 py-2.5 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg font-medium hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:-translate-y-0.5"
            >
              {uploading ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Upload className="w-4 h-4 mr-2" />
              )}
              {uploading ? 'Uploading...' : 'Upload Document'}
            </button>
          </div>

          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
              <div className="flex items-center space-x-2 text-red-600 dark:text-red-400">
                <AlertCircle className="w-4 h-4" />
                <span className="text-sm">{error}</span>
              </div>
            </div>
          )}
        </form>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <FileText className="w-5 h-5 text-blue-500" />
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Your Documents
              </h2>
            </div>
            <div className="flex items-center gap-3">
              {unprocessedCount > 0 && (
                <span className="text-xs px-2 py-1 bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 rounded-full">
                  {unprocessedCount} ready for AI
                </span>
              )}
              <span className="text-sm text-gray-500 dark:text-gray-400">
                {documents.length} document{documents.length !== 1 ? 's' : ''}
              </span>
            </div>
          </div>
        </div>

        <div className="divide-y divide-gray-200 dark:divide-gray-700">
          {documents.length === 0 ? (
            <div className="p-12 text-center">
              <File className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-500 dark:text-gray-400">No documents uploaded yet</p>
              <p className="text-sm text-gray-400 mt-1">Upload your first document to get started</p>
            </div>
          ) : (
            documents.map((doc) => (
              <div key={doc.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                <div 
                  className="p-4 cursor-pointer"
                  onClick={() => setExpandedDoc(expandedDoc === doc.id ? null : doc.id)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-3 flex-1">
                      <div className="text-2xl">
                        {getFileIcon(doc.filename)}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-medium text-gray-900 dark:text-white">
                            {doc.filename}
                          </h3>
                          {doc.summary && (
                            <span className="text-xs inline-flex items-center px-2 py-0.5 rounded-full bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300">
                              <CheckCircle2 className="w-3 h-3 mr-1" />
                              AI Processed
                            </span>
                          )}
                          {!doc.summary && (
                            <span className="text-xs inline-flex items-center px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400">
                              <AlertCircle className="w-3 h-3 mr-1" />
                              Not processed
                            </span>
                          )}
                        </div>
                        <div className="flex items-center space-x-4 mt-1 text-sm text-gray-500 dark:text-gray-400">
                          <div className="flex items-center space-x-1">
                            <BookOpen className="w-3 h-3" />
                            <span>{doc.course?.name || 'Unknown Course'}</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Clock className="w-3 h-3" />
                            <span>{formatDate(doc.uploaded_at)}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      {!doc.summary && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleProcessDocument(doc.id);
                          }}
                          disabled={processingDocId === doc.id}
                          className="p-1.5 text-purple-500 hover:bg-purple-50 dark:hover:bg-purple-900/20 rounded-lg transition-colors disabled:opacity-50"
                          title="Generate AI Summary"
                        >
                          {processingDocId === doc.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Zap className="w-4 h-4" />
                          )}
                        </button>
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(doc.id);
                        }}
                        disabled={deletingDocId === doc.id}
                        className="p-1.5 text-gray-400 hover:text-red-500 transition-colors disabled:opacity-50"
                        title="Delete document"
                      >
                        {deletingDocId === doc.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {expandedDoc === doc.id && (
                  <div className="px-4 pb-4 pt-0 border-t border-gray-100 dark:border-gray-700">
                    <div className="space-y-4">
                      {doc.summary ? (
                        <>
                          <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
                            <div className="flex items-center gap-2 mb-2">
                              <Brain className="w-4 h-4 text-purple-500" />
                              <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                                AI Summary
                              </h4>
                            </div>
                            <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed whitespace-pre-wrap">
                              {doc.summary}
                            </p>
                          </div>
                          {doc.keywords && (
                            <div>
                              <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                                ðŸ”‘ Key Concepts
                              </h4>
                              <div className="flex flex-wrap gap-2">
                                {doc.keywords.split(',').map((keyword, idx) => (
                                  <span
                                    key={idx}
                                    className="px-2 py-1 text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded-full"
                                  >
                                    {keyword.trim()}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-6 text-center">
                          <div className="flex justify-center mb-3">
                            <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center">
                              <Sparkles className="w-6 h-6 text-purple-500" />
                            </div>
                          </div>
                          <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                            This document hasn't been processed by AI yet.
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-500 mb-4">
                            Generate a summary and extract key concepts to save study time.
                          </p>
                          <button
                            onClick={() => handleProcessDocument(doc.id)}
                            disabled={processingDocId === doc.id}
                            className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white text-sm rounded-lg font-medium hover:shadow-lg transition-all disabled:opacity-50"
                          >
                            {processingDocId === doc.id ? (
                              <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                Processing...
                              </>
                            ) : (
                              <>
                                <Sparkles className="w-4 h-4 mr-2" />
                                Generate with AI
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {unprocessedCount > 0 && (
        <div className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-xl p-4">
          <div className="flex items-start space-x-3">
            <div className="p-2 bg-white dark:bg-gray-800 rounded-lg shadow-sm">
              <Brain className="w-5 h-5 text-purple-500" />
            </div>
            <div>
              <h4 className="font-medium text-gray-900 dark:text-white text-sm">
                AI Ready Documents
              </h4>
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                You have {unprocessedCount} document{unprocessedCount !== 1 ? 's' : ''} ready for AI processing.
                Click the <Zap className="w-3 h-3 inline text-purple-500" /> button on any document to generate instant summaries and key concepts.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DocumentUpload;
