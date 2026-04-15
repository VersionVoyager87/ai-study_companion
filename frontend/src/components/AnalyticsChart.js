import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  Filler
} from 'chart.js';
import { Line, Bar, Pie } from 'react-chartjs-2';

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  Filler
);

const AnalyticsChart = ({ data, type = 'line', title = '', height = 300, options = {} }) => {
  const getChartComponent = () => {
    switch (type) {
      case 'line':
        return Line;
      case 'bar':
        return Bar;
      case 'pie':
        return Pie;
      default:
        return Line;
    }
  };

  const defaultOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          color: document.documentElement.classList.contains('dark') ? '#fff' : '#000',
          font: {
            size: 12
          }
        }
      },
      title: {
        display: !!title,
        text: title,
        color: document.documentElement.classList.contains('dark') ? '#fff' : '#000',
        font: {
          size: 14,
          weight: 'bold'
        }
      },
      tooltip: {
        mode: 'index',
        intersect: false,
        backgroundColor: document.documentElement.classList.contains('dark') ? '#1f2937' : '#fff',
        titleColor: document.documentElement.classList.contains('dark') ? '#fff' : '#000',
        bodyColor: document.documentElement.classList.contains('dark') ? '#d1d5db' : '#374151'
      }
    },
    scales: type !== 'pie' ? {
      x: {
        grid: {
          color: document.documentElement.classList.contains('dark') ? '#374151' : '#e5e7eb'
        },
        ticks: {
          color: document.documentElement.classList.contains('dark') ? '#d1d5db' : '#374151'
        }
      },
      y: {
        grid: {
          color: document.documentElement.classList.contains('dark') ? '#374151' : '#e5e7eb'
        },
        ticks: {
          color: document.documentElement.classList.contains('dark') ? '#d1d5db' : '#374151'
        }
      }
    } : {}
  };

  const ChartComponent = getChartComponent();
  const mergedOptions = { ...defaultOptions, ...options };

  return (
    <div className="w-full" style={{ height: `${height}px` }}>
      <ChartComponent data={data} options={mergedOptions} />
    </div>
  );
};

// Pre-defined chart configurations for common use cases
export const StudyHoursChart = ({ weeklyData }) => {
  const data = {
    labels: weeklyData?.map(d => d.week) || ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
    datasets: [
      {
        label: 'Study Hours',
        data: weeklyData?.map(d => d.hours) || [0, 0, 0, 0],
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.2)',
        tension: 0.4,
        fill: true,
        pointBackgroundColor: 'rgb(59, 130, 246)',
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6
      }
    ]
  };
  return <AnalyticsChart data={data} type="line" title="Weekly Study Hours" height={300} />;
};

export const CompletionRateChart = ({ completionRate }) => {
  const data = {
    labels: ['Completed', 'Not Completed'],
    datasets: [
      {
        label: 'Study Sessions',
        data: [completionRate.completed || 0, completionRate.notCompleted || 0],
        backgroundColor: ['rgb(34, 197, 94)', 'rgb(239, 68, 68)'],
        borderColor: ['rgb(22, 163, 74)', 'rgb(220, 38, 38)'],
        borderWidth: 1
      }
    ]
  };
  return <AnalyticsChart data={data} type="pie" title="Session Completion Rate" height={250} />;
};

export const CourseDistributionChart = ({ courses }) => {
  const data = {
    labels: courses?.map(c => c.name) || [],
    datasets: [
      {
        label: 'Study Time (hours)',
        data: courses?.map(c => c.studyHours) || [],
        backgroundColor: courses?.map(c => c.color) || [
          '#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899'
        ],
        borderColor: '#fff',
        borderWidth: 2
      }
    ]
  };
  return <AnalyticsChart data={data} type="pie" title="Study Time by Course" height={300} />;
};

export const ProductivityTrendChart = ({ productivityData }) => {
  const data = {
    labels: productivityData?.map(d => d.date) || [],
    datasets: [
      {
        label: 'Focus Score',
        data: productivityData?.map(d => d.focusScore) || [],
        borderColor: 'rgb(139, 92, 246)',
        backgroundColor: 'rgba(139, 92, 246, 0.1)',
        tension: 0.4,
        fill: true,
        yAxisID: 'y'
      },
      {
        label: 'Study Hours',
        data: productivityData?.map(d => d.hours) || [],
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        tension: 0.4,
        fill: true,
        yAxisID: 'y1'
      }
    ]
  };
  
  const options = {
    plugins: {
      legend: {
        position: 'top'
      },
      title: {
        display: true,
        text: 'Productivity Trends'
      },
      tooltip: {
        mode: 'index',
        intersect: false
      }
    },
    scales: {
      y: {
        type: 'linear',
        display: true,
        position: 'left',
        title: {
          display: true,
          text: 'Focus Score'
        },
        min: 0,
        max: 100,
        grid: {
          color: document.documentElement.classList.contains('dark') ? '#374151' : '#e5e7eb'
        },
        ticks: {
          color: document.documentElement.classList.contains('dark') ? '#d1d5db' : '#374151'
        }
      },
      y1: {
        type: 'linear',
        display: true,
        position: 'right',
        title: {
          display: true,
          text: 'Study Hours'
        },
        grid: {
          drawOnChartArea: false
        },
        ticks: {
          color: document.documentElement.classList.contains('dark') ? '#d1d5db' : '#374151'
        }
      },
      x: {
        grid: {
          color: document.documentElement.classList.contains('dark') ? '#374151' : '#e5e7eb'
        },
        ticks: {
          color: document.documentElement.classList.contains('dark') ? '#d1d5db' : '#374151'
        }
      }
    }
  };
  
  return <AnalyticsChart data={data} type="line" title="Productivity Trends" height={350} options={options} />;
};

export default AnalyticsChart;