import React, { useState, useEffect } from 'react';
import { useStudy } from '../context/StudyContext';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import toast from 'react-hot-toast';
import { 
  BookOpen, 
  Plus, 
  Trash2, 
  Edit, 
  Save, 
  X,
  Loader2,
  User,
  Clock,
  Palette,
  GraduationCap,
  Shield,
  Users,
  Eye,
  EyeOff,
  CheckCircle,
  AlertCircle,
  Calendar
} from 'lucide-react';

const CourseForm = () => {
  const { courses, fetchCourses, loading } = useStudy();
  const { user, userRole, isAdmin, isInstructor, isStudent } = useAuth();
  
  // Form state
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [instructor, setInstructor] = useState('');
  const [creditHours, setCreditHours] = useState(3);
  const [department, setDepartment] = useState('');
  const [semester, setSemester] = useState('');
  const [academicYear, setAcademicYear] = useState('2026-2027');
  const [maxStudents, setMaxStudents] = useState(50);
  const [color, setColor] = useState('#3B82F6');
  const [status, setStatus] = useState('published'); // ✅ Lowercase to match backend enum
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [showForm, setShowForm] = useState(true);
  const [viewMode, setViewMode] = useState('my');
  const [availableCourses, setAvailableCourses] = useState([]);
  const [loadingAvailable, setLoadingAvailable] = useState(false);

  // Semester options
  const semesters = [
    { value: 'Fall', label: 'Fall Semester', months: 'August - December', icon: '🍂' },
    { value: 'Spring', label: 'Spring Semester', months: 'January - May', icon: '🌸' },
    { value: 'Summer', label: 'Summer Session', months: 'May - August', icon: '☀️' },
    { value: 'Winter', label: 'Winter Session', months: 'December - January', icon: '❄️' }
  ];

  const academicYears = ['2024-2025', '2025-2026', '2026-2027', '2027-2028', '2028-2029'];

  const getFullSemesterDisplay = (sem, year) => {
    const semesterInfo = semesters.find(s => s.value === sem);
    return `${semesterInfo?.label || sem} ${year} (${semesterInfo?.months || ''})`;
  };

  useEffect(() => {
    if (isStudent() && viewMode === 'available') {
      fetchAvailableCourses();
    }
  }, [viewMode, isStudent]);

  const fetchAvailableCourses = async () => {
    setLoadingAvailable(true);
    try {
      const res = await api.get('/courses/available');
      setAvailableCourses(res.data);
    } catch (error) {
      console.error('Error fetching available courses:', error);
    } finally {
      setLoadingAvailable(false);
    }
  };

  const handleEnroll = async (courseId, courseName) => {
    try {
      await api.post(`/courses/${courseId}/enroll`);
      toast.success(`Enrolled in ${courseName} successfully!`);
      fetchAvailableCourses();
      fetchCourses();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to enroll');
    }
  };

  const handleDrop = async (courseId, courseName) => {
    if (window.confirm(`Are you sure you want to drop ${courseName}?`)) {
      try {
        await api.delete(`/courses/${courseId}/drop`);
        toast.success(`Dropped ${courseName}`);
        fetchCourses();
      } catch (error) {
        toast.error(error.response?.data?.detail || 'Failed to drop course');
      }
    }
  };

  const canEditCourse = (course) => {
    if (isAdmin()) return true;
    if (isInstructor() && course.user_id === user?.id) return true;
    return false;
  };

  const canDeleteCourse = (course) => {
    if (isAdmin()) return true;
    return false;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const fullSemester = `${semester} ${academicYear}`;
      
      const courseData = {
        name, 
        code, 
        description, 
        instructor, 
        credit_hours: creditHours, 
        department, 
        semester: fullSemester,
        max_students: maxStudents, 
        color, 
        status: status.toLowerCase() // ✅ Ensure lowercase for backend enum
      };
      
      if (editingCourse) {
        if (!canEditCourse(editingCourse)) {
          toast.error('You do not have permission to edit this course');
          return;
        }
        await api.put(`/courses/${editingCourse.id}/`, courseData);
        toast.success('Course updated successfully');
        setEditingCourse(null);
      } else {
        await api.post('/courses/', courseData);
        toast.success('Course added successfully');
      }
      fetchCourses();
      resetForm();
    } catch (err) {
      const errorMsg = err.response?.data?.detail || 'Failed to save course';
      toast.error(errorMsg);
      console.error('Error:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (course) => {
    if (!canEditCourse(course)) {
      toast.error('You do not have permission to edit this course');
      return;
    }
    setEditingCourse(course);
    setName(course.name);
    setCode(course.code || '');
    setDescription(course.description || '');
    setInstructor(course.instructor || '');
    setCreditHours(course.credit_hours || 3);
    setDepartment(course.department || '');
    
    if (course.semester) {
      const parts = course.semester.split(' ');
      const sem = parts[0];
      const year = parts[1];
      setSemester(sem);
      setAcademicYear(year || '2026-2027');
    } else {
      setSemester('Fall');
      setAcademicYear('2026-2027');
    }
    
    setMaxStudents(course.max_students || 50);
    setColor(course.color || '#3B82F6');
    setStatus(course.status?.toLowerCase() || 'published');
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id, name, course) => {
    if (!canDeleteCourse(course)) {
      toast.error('You do not have permission to delete this course');
      return;
    }
    if (window.confirm(`Delete "${name}"? This action cannot be undone.`)) {
      try {
        await api.delete(`/courses/${id}/`);
        fetchCourses();
        toast.success(`"${name}" deleted successfully`);
        if (editingCourse?.id === id) {
          resetForm();
          setEditingCourse(null);
        }
      } catch (err) {
        toast.error('Failed to delete course');
      }
    }
  };

  const resetForm = () => {
    setName('');
    setCode('');
    setDescription('');
    setInstructor('');
    setCreditHours(3);
    setDepartment('');
    setSemester('Fall');
    setAcademicYear('2026-2027');
    setMaxStudents(50);
    setColor('#3B82F6');
    setStatus('published');
    setEditingCourse(null);
  };

  const cancelEdit = () => {
    resetForm();
    setEditingCourse(null);
  };

  const colorPresets = [
    '#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', 
    '#06B6D4', '#84CC16', '#F97316', '#14B8A6', '#6366F1', '#A855F7'
  ];

  const getStatusBadge = (status) => {
    const statusLower = status?.toLowerCase() || 'draft';
    const statusConfig = {
      draft: { color: 'bg-gray-100 text-gray-700', icon: AlertCircle, label: 'Draft' },
      published: { color: 'bg-green-100 text-green-700', icon: CheckCircle, label: 'Published' },
      archived: { color: 'bg-yellow-100 text-yellow-700', icon: EyeOff, label: 'Archived' },
      inactive: { color: 'bg-red-100 text-red-700', icon: EyeOff, label: 'Inactive' }
    };
    const config = statusConfig[statusLower] || statusConfig.draft;
    const Icon = config.icon;
    return (
      <span className={`inline-flex items-center px-2 py-1 text-xs rounded-full ${config.color}`}>
        <Icon className="w-3 h-3 mr-1" />
        {config.label}
      </span>
    );
  };

  const getPageTitle = () => {
    if (isAdmin()) return "Course Management";
    if (isInstructor()) return "My Courses";
    return "My Courses";
  };

  const getPageDescription = () => {
    if (isAdmin()) return "Manage all courses in the system";
    if (isInstructor()) return "Manage courses you teach";
    return "View and manage your enrolled courses";
  };

  // Render student view
  if (isStudent()) {
    return (
      <div className="space-y-8">
        <div>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{getPageTitle()}</h1>
              <p className="text-gray-500 dark:text-gray-400 mt-1">{getPageDescription()}</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setViewMode('my')}
                className={`px-4 py-2 rounded-lg font-medium transition-all ${viewMode === 'my' ? 'bg-blue-500 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'}`}
              >
                My Courses
              </button>
              <button
                onClick={() => setViewMode('available')}
                className={`px-4 py-2 rounded-lg font-medium transition-all ${viewMode === 'available' ? 'bg-blue-500 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'}`}
              >
                Available Courses
              </button>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              {viewMode === 'my' ? 'Your Enrolled Courses' : 'Available Courses'}
            </h2>
          </div>
          
          {viewMode === 'available' && loadingAvailable ? (
            <div className="p-12 text-center">
              <Loader2 className="w-8 h-8 text-blue-500 animate-spin mx-auto mb-3" />
              <p className="text-gray-500">Loading available courses...</p>
            </div>
          ) : viewMode === 'available' && availableCourses.length === 0 ? (
            <div className="p-12 text-center">
              <BookOpen className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-500">No courses available for enrollment</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200 dark:divide-gray-700">
              {(viewMode === 'my' ? courses : availableCourses).map((course) => (
                <div key={course.id} className="p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-1">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: course.color }} />
                        <h3 className="font-semibold text-gray-900 dark:text-white">{course.name}</h3>
                        {course.code && <span className="text-xs text-gray-500">{course.code}</span>}
                        {getStatusBadge(course.status)}
                      </div>
                      {course.instructor && (
                        <p className="text-sm text-gray-500 flex items-center space-x-1 mt-1">
                          <User className="w-3 h-3" />
                          <span>{course.instructor}</span>
                        </p>
                      )}
                      {course.description && (
                        <p className="text-sm text-gray-500 mt-1 line-clamp-2">{course.description}</p>
                      )}
                      <div className="flex items-center space-x-4 mt-2 text-xs text-gray-400">
                        <span>{course.credit_hours} credits</span>
                        {course.department && <span>{course.department}</span>}
                        {course.semester && <span>{course.semester}</span>}
                      </div>
                    </div>
                    <div className="ml-4">
                      {viewMode === 'my' ? (
                        <button
                          onClick={() => handleDrop(course.id, course.name)}
                          className="px-3 py-1 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          Drop
                        </button>
                      ) : (
                        <button
                          onClick={() => handleEnroll(course.id, course.name)}
                          className="px-4 py-2 text-sm bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                        >
                          Enroll
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Render instructor/admin view
  return (
    <div className="space-y-8">
      <div>
        <div className="flex items-center space-x-2">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{getPageTitle()}</h1>
          {isAdmin() && (
            <span className="px-2 py-1 text-xs bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-full flex items-center">
              <Shield className="w-3 h-3 mr-1" />
              Admin
            </span>
          )}
        </div>
        <p className="text-gray-500 dark:text-gray-400 mt-1">{getPageDescription()}</p>
      </div>

      {/* Add/Edit Course Form */}
      {(isInstructor() || isAdmin()) && showForm && (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                {editingCourse ? <Edit className="w-5 h-5 text-orange-500" /> : <Plus className="w-5 h-5 text-green-500" />}
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  {editingCourse ? 'Edit Course' : 'Create New Course'}
                </h2>
              </div>
              {editingCourse && (
                <button onClick={cancelEdit} className="text-gray-400 hover:text-gray-600">
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>
          
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Course Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Course Name *</label>
                <div className="relative">
                  <BookOpen className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input type="text" value={name} onChange={(e) => setName(e.target.value)} required
                    className="w-full pl-9 pr-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    placeholder="e.g., Advanced Machine Learning" />
                </div>
              </div>

              {/* Course Code */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Course Code</label>
                <input type="text" value={code} onChange={(e) => setCode(e.target.value)}
                  className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="e.g., CS 601" />
              </div>

              {/* Instructor */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Instructor</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input type="text" value={instructor} onChange={(e) => setInstructor(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    placeholder="Dr. Jane Smith" />
                </div>
              </div>

              {/* Credit Hours */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Credit Hours</label>
                <div className="relative">
                  <Clock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input type="number" value={creditHours} onChange={(e) => setCreditHours(parseInt(e.target.value))}
                    className="w-full pl-9 pr-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    min="1" max="6" step="1" />
                </div>
              </div>

              {/* Department */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Department</label>
                <input type="text" value={department} onChange={(e) => setDepartment(e.target.value)}
                  className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="Computer Science" />
              </div>

              {/* Semester */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Semester</label>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    className="px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    {semesters.map(s => (
                      <option key={s.value} value={s.value}>
                        {s.icon} {s.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={academicYear}
                    onChange={(e) => setAcademicYear(e.target.value)}
                    className="px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    {academicYears.map(year => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                </div>
                {semester && academicYear && (
                  <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {getFullSemesterDisplay(semester, academicYear)}
                  </p>
                )}
              </div>

              {/* Max Students */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Max Students</label>
                <div className="relative">
                  <Users className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input type="number" value={maxStudents} onChange={(e) => setMaxStudents(parseInt(e.target.value))}
                    className="w-full pl-9 pr-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    min="1" max="500" />
                </div>
              </div>

              {/* Course Color */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Course Color</label>
                <div className="flex items-center space-x-2">
                  <div className="relative flex-1">
                    <Palette className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input type="color" value={color} onChange={(e) => setColor(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700" />
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {colorPresets.map(presetColor => (
                      <button key={presetColor} type="button" onClick={() => setColor(presetColor)}
                        className={`w-6 h-6 rounded-full border-2 transition-all ${color === presetColor ? 'border-gray-900 scale-110' : 'border-transparent'}`}
                        style={{ backgroundColor: presetColor }} />
                    ))}
                  </div>
                </div>
              </div>

              {/* Status */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Status</label>
                <select value={status} onChange={(e) => setStatus(e.target.value)}
                  className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
                  <option value="draft">Draft (Hidden from students)</option>
                  <option value="published">Published (Visible to students)</option>
                  <option value="archived">Archived (Past courses)</option>
                  <option value="inactive">Inactive (Not offered)</option>
                </select>
                <p className="text-xs text-gray-500 mt-1">
                  {status === 'published' && 'Students can view and enroll in this course'}
                  {status === 'draft' && 'Only instructors and admins can see this course'}
                  {status === 'archived' && 'Course is archived and not available for enrollment'}
                  {status === 'inactive' && 'Course is inactive and not offered this semester'}
                </p>
              </div>

              {/* Description */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Description</label>
                <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows="4"
                  className="w-full px-3 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
                  placeholder="Course description, learning objectives, prerequisites, and syllabus overview..." />
              </div>
            </div>

            <div className="flex justify-end space-x-3 pt-2">
              {editingCourse && (
                <button type="button" onClick={cancelEdit}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50">
                  Cancel
                </button>
              )}
              <button type="submit" disabled={isSubmitting || !name.trim()}
                className="inline-flex items-center px-5 py-2.5 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg font-medium hover:shadow-lg disabled:opacity-50">
                {isSubmitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : editingCourse ? <Save className="w-4 h-4 mr-2" /> : <Plus className="w-4 h-4 mr-2" />}
                {editingCourse ? 'Update Course' : 'Create Course'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Courses List */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            {isAdmin() ? 'All Courses' : 'Your Courses'}
          </h2>
        </div>

        {loading ? (
          <div className="p-12 text-center"><Loader2 className="w-8 h-8 text-blue-500 animate-spin mx-auto mb-3" /><p>Loading courses...</p></div>
        ) : courses.length === 0 ? (
          <div className="p-12 text-center"><BookOpen className="w-12 h-12 text-gray-400 mx-auto mb-3" /><p>No courses yet. Create your first course above.</p></div>
        ) : (
          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {courses.map((course) => (
              <div key={course.id} className="group p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-1">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: course.color }} />
                      <h3 className="font-semibold text-gray-900 dark:text-white">{course.name}</h3>
                      {course.code && <span className="text-xs text-gray-500">{course.code}</span>}
                      {getStatusBadge(course.status)}
                    </div>
                    {course.instructor && <p className="text-sm text-gray-500 flex items-center space-x-1 mt-1"><User className="w-3 h-3" /><span>{course.instructor}</span></p>}
                    <div className="flex items-center space-x-4 mt-2 text-xs text-gray-400">
                      <span>{course.credit_hours} credits</span>
                      {course.department && <span>{course.department}</span>}
                      {course.semester && <span>{course.semester}</span>}
                      <span><Users className="w-3 h-3 inline mr-1" />{course.current_enrollment || 0}/{course.max_students || 50}</span>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    {canEditCourse(course) && (
                      <button onClick={() => handleEdit(course)} className="p-1.5 text-blue-500 hover:bg-blue-50 rounded-lg" title="Edit">
                        <Edit className="w-4 h-4" />
                      </button>
                    )}
                    {canDeleteCourse(course) && (
                      <button onClick={() => handleDelete(course.id, course.name, course)} className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg" title="Delete">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default CourseForm;