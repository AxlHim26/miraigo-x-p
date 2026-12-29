import { apiRequest } from "@/lib/api-client";
import type {
  AdminLoginRequest,
  AdminProfile,
  ChapterRequest,
  Course,
  CourseChapter,
  CourseLesson,
  CourseRequest,
  CourseSection,
  CreateUserRequest,
  LessonRequest,
  SectionRequest,
  UpdateUserRequest,
  UserAccount
} from "@/lib/types";

export const loginAdmin = (payload: AdminLoginRequest) =>
  apiRequest<AdminProfile>("/api/v1/auth/authenticate", {
    method: "POST",
    body: JSON.stringify(payload)
  });

export const getProfile = () => apiRequest<AdminProfile>("/api/v1/users/me");
export const logout = () => apiRequest<void>("/api/v1/auth/logout", { method: "POST" });

export const getCourses = (tree = true) =>
  apiRequest<Course[]>(`/api/v1/courses?tree=${tree}`);

export const createCourse = (payload: CourseRequest) =>
  apiRequest<Course>("/api/v1/courses", {
    method: "POST",
    body: JSON.stringify(payload)
  });

export const updateCourse = (id: number, payload: CourseRequest) =>
  apiRequest<Course>(`/api/v1/courses/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload)
  });

export const deleteCourse = (id: number) =>
  apiRequest<void>(`/api/v1/courses/${id}`, {
    method: "DELETE"
  });

export const createChapter = (courseId: number, payload: ChapterRequest) =>
  apiRequest<CourseChapter>(`/api/v1/courses/${courseId}/chapters`, {
    method: "POST",
    body: JSON.stringify(payload)
  });

export const updateChapter = (id: number, payload: ChapterRequest) =>
  apiRequest<CourseChapter>(`/api/v1/chapters/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload)
  });

export const deleteChapter = (id: number) =>
  apiRequest<void>(`/api/v1/chapters/${id}`, {
    method: "DELETE"
  });

export const createSection = (chapterId: number, payload: SectionRequest) =>
  apiRequest<CourseSection>(`/api/v1/chapters/${chapterId}/sections`, {
    method: "POST",
    body: JSON.stringify(payload)
  });

export const updateSection = (id: number, payload: SectionRequest) =>
  apiRequest<CourseSection>(`/api/v1/sections/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload)
  });

export const deleteSection = (id: number) =>
  apiRequest<void>(`/api/v1/sections/${id}`, {
    method: "DELETE"
  });

export const createLesson = (sectionId: number, payload: LessonRequest) =>
  apiRequest<CourseLesson>(`/api/v1/sections/${sectionId}/lessons`, {
    method: "POST",
    body: JSON.stringify(payload)
  });

export const updateLesson = (id: number, payload: LessonRequest) =>
  apiRequest<CourseLesson>(`/api/v1/lessons/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload)
  });

export const deleteLesson = (id: number) =>
  apiRequest<void>(`/api/v1/lessons/${id}`, {
    method: "DELETE"
  });

export const getUsers = () => apiRequest<UserAccount[]>("/api/v1/admin/users");

export const createUser = (payload: CreateUserRequest) =>
  apiRequest<UserAccount>("/api/v1/admin/users", {
    method: "POST",
    body: JSON.stringify(payload)
  });

export const updateUser = (id: number, payload: UpdateUserRequest) =>
  apiRequest<UserAccount>(`/api/v1/admin/users/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload)
  });

export const deleteUser = (id: number) =>
  apiRequest<void>(`/api/v1/admin/users/${id}`, {
    method: "DELETE"
  });
