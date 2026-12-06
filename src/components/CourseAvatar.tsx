import { Avatar } from '@mui/material';
import type { Course } from '../domain/types';

export default function CourseAvatar({ course, size = 36 }: { course: Pick<Course, 'nombre' | 'color'>; size?: number }) {
  return (
    <Avatar sx={{ bgcolor: course.color, width: size, height: size, fontSize: size * 0.45, fontWeight: 700 }}>
      {course.nombre.trim().charAt(0).toUpperCase() || '?'}
    </Avatar>
  );
}
