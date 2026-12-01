'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle, Check, Link2, MessageSquare, Paperclip, Plus, Trash2, Upload,
} from 'lucide-react';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Modal from '@/components/ui/Modal';
import { apiDelete, apiFetch, apiPatch, apiPost, errorMessage } from '@/lib/apiClient';
import {
  formatBytes, formatDate, priorityColor, relativeTime, taskStatusColor, taskStatusLabel,
} from '@/lib/format';
import {
  PRIORITIES, TASK_STATUSES,
  type CommentDTO, type FileAttachmentDTO, type MembershipDTO, type Priority,
  type ProjectDTO, type TaskDTO, type TaskStatus,
} from '@/types/work';

interface Props {
  workspaceId: string;
  projects: ProjectDTO[];
  members: MembershipDTO[];
  canEditTasks: boolean;
  canDeleteTasks: boolean;
  onRefreshProjects: () => Promise<void>;
  onNotice: (type: 'success' | 'error', message: string) => void;
}

export default function WorkspaceTasksTab({
  workspaceId,
  projects,
  members,
  canEditTasks,
  canDeleteTasks,
  onRefreshProjects,
  onNotice,
}: Props) {
  const [projectId, setProjectId] = useState(projects[0]?.id ?? '');
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [tasks, setTasks] = useState<TaskDTO[]>([]);
  const [loading, setLoading] = useState(false);

  // Create task modal
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [createForm, setCreateForm] = useState<{
    title: string;
    description: string;
    status: TaskStatus;
    priority: Priority;
    deadline: string;
    assigneeId: string;
    tags: string;
    dependsOn: string[];
  }>({
    title: '',
    description: '',
    status: 'todo',
    priority: 'medium',
    deadline: '',
    assigneeId: '',
    tags: '',
    dependsOn: [],
  });

  // Task detail modal
  const [activeTask, setActiveTask] = useState<TaskDTO | null>(null);
  const [comments, setComments] = useState<CommentDTO[]>([]);
  const [taskFiles, setTaskFiles] = useState<FileAttachmentDTO[]>([]);
  const [commentText, setCommentText] = useState('');
  const [newDepId, setNewDepId] = useState('');
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TaskDTO | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!projectId && projects[0]) setProjectId(projects[0].id);
    else if (projectId && !projects.some((p) => p.id === projectId)) setProjectId(projects[0]?.id ?? '');
  }, [projects, projectId]);

  const loadTasks = useCallback(async (pid: string) => {
    if (!pid) {
      setTasks([]);
      return;
    }
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (overdueOnly) params.set('overdue', 'true');
      const { data } = await apiFetch<{ items: TaskDTO[] }>(`/api/projects/${pid}/tasks?${params.toString()}`);
      setTasks(data.items);
    } catch (err) {
      onNotice('error', errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [overdueOnly, onNotice]);

  useEffect(() => {
    void loadTasks(projectId);
  }, [projectId, loadTasks]);

  const loadTaskDetails = async (task: TaskDTO) => {
    setActiveTask(task);
    try {
      const [commentsRes, filesRes] = await Promise.all([
        apiFetch<{ items: CommentDTO[] }>(`/api/tasks/${task.id}/comments`),
        apiFetch<{ items: FileAttachmentDTO[] }>(`/api/workspaces/${workspaceId}/attachments?taskId=${task.id}`),
      ]);
      setComments(commentsRes.data.items);
      setTaskFiles(filesRes.data.items);
    } catch (err) {
      onNotice('error', errorMessage(err));
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId) return;
    setSaving(true);
    try {
      await apiPost(`/api/projects/${projectId}/tasks`, {
        title: createForm.title.trim(),
        description: createForm.description.trim(),
        status: createForm.status,
        priority: createForm.priority,
        deadline: createForm.deadline || undefined,
        assigneeId: createForm.assigneeId || undefined,
        tags: createForm.tags.split(',').map((s) => s.trim()).filter(Boolean),
        dependsOn: createForm.dependsOn,
      });
      setShowCreate(false);
      setCreateForm({
        title: '', description: '', status: 'todo', priority: 'medium',
        deadline: '', assigneeId: '', tags: '', dependsOn: [],
      });
      onNotice('success', 'Task created.');
      await Promise.all([loadTasks(projectId), onRefreshProjects()]);
    } catch (err) {
      onNotice('error', errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateTask = async (taskId: string, patch: Record<string, unknown>) => {
    try {
      const { data } = await apiPatch<{ task: TaskDTO }>(`/api/tasks/${taskId}`, patch);
      setTasks((prev) => prev.map((t) => (t.id === taskId ? data.task : t)));
      if (activeTask?.id === taskId) setActiveTask(data.task);
      await onRefreshProjects();
    } catch (err) {
      onNotice('error', errorMessage(err));
    }
  };

  const handleAddDependency = async () => {
    if (!activeTask || !newDepId) return;
    try {
      const { data } = await apiPost<{ task: TaskDTO }>(`/api/tasks/${activeTask.id}/dependencies`, {
        dependsOnTaskId: newDepId,
      });
      setActiveTask(data.task);
      setTasks((prev) => prev.map((t) => (t.id === activeTask.id ? data.task : t)));
      setNewDepId('');
      onNotice('success', 'Dependency linked.');
    } catch (err) {
      onNotice('error', errorMessage(err));
    }
  };

  const handleRemoveDependency = async (depId: string) => {
    if (!activeTask) return;
    try {
      await apiDelete(`/api/tasks/${activeTask.id}/dependencies?dependsOnTaskId=${depId}`);
      await loadTasks(projectId);
      setActiveTask((prev) => prev ? { ...prev, dependsOn: prev.dependsOn.filter((d) => d !== depId) } : null);
    } catch (err) {
      onNotice('error', errorMessage(err));
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTask || !commentText.trim()) return;
    try {
      const { data } = await apiPost<{ comment: CommentDTO }>(`/api/tasks/${activeTask.id}/comments`, {
        body: commentText.trim(),
      });
      setComments((c) => [...c, data.comment]);
      setCommentText('');
    } catch (err) {
      onNotice('error', errorMessage(err));
    }
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeTask) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('projectId', projectId);
      formData.append('taskId', activeTask.id);
      const res = await fetch(`/api/workspaces/${workspaceId}/attachments`, {
        method: 'POST',
        body: formData,
        credentials: 'same-origin',
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json?.error?.message ?? 'Upload failed.');
      }
      setTaskFiles((prev) => [json.data.attachment as FileAttachmentDTO, ...prev]);
      onNotice('success', `Uploaded "${file.name}".`);
    } catch (err) {
      onNotice('error', errorMessage(err));
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDeleteTask = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiDelete(`/api/tasks/${deleteTarget.id}`);
      if (activeTask?.id === deleteTarget.id) setActiveTask(null);
      setDeleteTarget(null);
      onNotice('success', 'Task deleted.');
      await Promise.all([loadTasks(projectId), onRefreshProjects()]);
    } catch (err) {
      onNotice('error', errorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  if (projects.length === 0) {
    return (
      <div className="card" style={{ padding: 48, textAlign: 'center' }}>
        <h3 style={{ fontWeight: 700, marginBottom: 6 }}>No projects available</h3>
        <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>Create a project in the Projects tab first to manage tasks.</p>
      </div>
    );
  }

  const taskById = new Map(tasks.map((t) => [t.id, t]));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            className="form-input"
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            style={{ width: 'auto', minWidth: 220, padding: '8px 12px', fontSize: 13 }}
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.title} ({p.progress}%)</option>
            ))}
          </select>
          <button
            type="button"
            className={`btn btn-sm ${viewMode === 'kanban' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setViewMode('kanban')}
          >
            Kanban
          </button>
          <button
            type="button"
            className={`btn btn-sm ${viewMode === 'list' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setViewMode('list')}
          >
            List
          </button>
          <label className="chip" style={{ cursor: 'pointer', background: overdueOnly ? 'var(--color-red-subtle)' : undefined }}>
            <input type="checkbox" checked={overdueOnly} onChange={(e) => setOverdueOnly(e.target.checked)} style={{ marginRight: 6 }} />
            Overdue only
          </label>
        </div>

        {canEditTasks && (
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowCreate(true)}>
            <Plus size={14} /> Add Task
          </button>
        )}
      </div>

      {loading ? (
        <div className="card" style={{ padding: 40, textAlign: 'center' }}>Loading tasks…</div>
      ) : viewMode === 'kanban' ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
          {TASK_STATUSES.map((col) => {
            const colTasks = tasks.filter((t) => t.status === col);
            return (
              <div key={col} style={{ background: 'var(--color-bg-secondary)', borderRadius: 12, padding: 12 }}>
                <div style={{ borderTop: `3px solid ${taskStatusColor[col]}`, paddingBottom: 10, marginBottom: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: 13, color: taskStatusColor[col] }}>{taskStatusLabel[col]}</strong>
                  <span className="badge badge-neutral">{colTasks.length}</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {colTasks.map((task) => {
                    const isOverdue = task.status !== 'completed' && task.deadline && new Date(task.deadline).getTime() < Date.now();
                    return (
                      <div
                        key={task.id}
                        className="card card-hoverable"
                        style={{ padding: 12, cursor: 'pointer' }}
                        onClick={() => void loadTaskDetails(task)}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                          <span className="chip" style={{ fontSize: 10, borderColor: priorityColor[task.priority], color: priorityColor[task.priority] }}>
                            {task.priority}
                          </span>
                          {task.deadline && (
                            <span style={{ fontSize: 11, color: isOverdue ? 'var(--color-red)' : 'var(--color-text-muted)' }}>
                              {isOverdue ? '⚠ ' : ''}{formatDate(task.deadline)}
                            </span>
                          )}
                        </div>
                        <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 4 }}>{task.title}</div>
                        {task.dependsOn.length > 0 && (
                          <div style={{ fontSize: 11, color: 'var(--color-saffron-dark)', marginBottom: 4 }}>
                            <Link2 size={11} /> Blocked by {task.dependsOn.length} task(s)
                          </div>
                        )}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
                          <span style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>
                            {task.assignee ? task.assignee.name : 'Unassigned'}
                          </span>
                          {canEditTasks && task.status !== 'completed' && (
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              title="Mark completed"
                              onClick={(e) => { e.stopPropagation(); void handleUpdateTask(task.id, { status: 'completed' }); }}
                            >
                              <Check size={13} />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card" style={{ overflowX: 'auto' }}>
          {tasks.length === 0 ? (
            <div style={{ padding: 36, textAlign: 'center', fontSize: 13, color: 'var(--color-text-muted)' }}>
              No tasks match the current filter.
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'var(--color-bg-secondary)', textAlign: 'left', fontSize: 12 }}>
                  <th style={{ padding: 12 }}>Task</th>
                  <th style={{ padding: 12 }}>Status</th>
                  <th style={{ padding: 12 }}>Priority</th>
                  <th style={{ padding: 12 }}>Assignee</th>
                  <th style={{ padding: 12 }}>Deadline</th>
                  <th style={{ padding: 12 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((task) => {
                  const isOverdue = task.status !== 'completed' && task.deadline && new Date(task.deadline).getTime() < Date.now();
                  return (
                    <tr key={task.id} style={{ borderTop: '1px solid var(--color-border)', cursor: 'pointer' }} onClick={() => void loadTaskDetails(task)}>
                      <td style={{ padding: 12, fontWeight: 600, fontSize: 13 }}>
                        {task.title}
                        {task.dependsOn.length > 0 && <div style={{ fontSize: 11, color: 'var(--color-saffron-dark)' }}>Depends on {task.dependsOn.length}</div>}
                      </td>
                      <td style={{ padding: 12 }} onClick={(e) => e.stopPropagation()}>
                        <select
                          className="form-input"
                          disabled={!canEditTasks}
                          value={task.status}
                          onChange={(e) => void handleUpdateTask(task.id, { status: e.target.value })}
                          style={{ width: 'auto', padding: '4px 8px', fontSize: 12 }}
                        >
                          {TASK_STATUSES.map((s) => <option key={s} value={s}>{taskStatusLabel[s]}</option>)}
                        </select>
                      </td>
                      <td style={{ padding: 12 }}><span className="chip" style={{ fontSize: 11 }}>{task.priority}</span></td>
                      <td style={{ padding: 12, fontSize: 12 }}>{task.assignee?.name ?? 'Unassigned'}</td>
                      <td style={{ padding: 12, fontSize: 12, color: isOverdue ? 'var(--color-red)' : undefined }}>
                        {formatDate(task.deadline)} {isOverdue ? '(Overdue)' : ''}
                      </td>
                      <td style={{ padding: 12 }} onClick={(e) => e.stopPropagation()}>
                        {canDeleteTasks && (
                          <button type="button" className="btn btn-ghost btn-sm" style={{ color: 'var(--color-red)' }} onClick={() => setDeleteTarget(task)}>
                            <Trash2 size={13} />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Create Task Modal */}
      <Modal open={showCreate} title="Create Task" onClose={() => setShowCreate(false)}>
        <form onSubmit={handleCreateTask} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="form-group">
            <label className="form-label">Title *</label>
            <input type="text" required minLength={2} className="form-input" value={createForm.title} onChange={(e) => setCreateForm((f) => ({ ...f, title: e.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea rows={3} className="form-input" value={createForm.description} onChange={(e) => setCreateForm((f) => ({ ...f, description: e.target.value }))} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div className="form-group">
              <label className="form-label">Priority</label>
              <select className="form-input" value={createForm.priority} onChange={(e) => setCreateForm((f) => ({ ...f, priority: e.target.value as Priority }))}>
                {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-input" value={createForm.status} onChange={(e) => setCreateForm((f) => ({ ...f, status: e.target.value as TaskStatus }))}>
                {TASK_STATUSES.map((s) => <option key={s} value={s}>{taskStatusLabel[s]}</option>)}
              </select>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div className="form-group">
              <label className="form-label">Assignee</label>
              <select className="form-input" value={createForm.assigneeId} onChange={(e) => setCreateForm((f) => ({ ...f, assigneeId: e.target.value }))}>
                <option value="">Unassigned</option>
                {members.map((m) => <option key={m.user.id} value={m.user.id}>{m.user.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Deadline</label>
              <input type="date" className="form-input" value={createForm.deadline} onChange={(e) => setCreateForm((f) => ({ ...f, deadline: e.target.value }))} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Tags (comma separated)</label>
            <input type="text" className="form-input" placeholder="backend, api, qa" value={createForm.tags} onChange={(e) => setCreateForm((f) => ({ ...f, tags: e.target.value }))} />
          </div>
          {tasks.length > 0 && (
            <div className="form-group">
              <label className="form-label">Depends on tasks</label>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {tasks.map((t) => {
                  const selected = createForm.dependsOn.includes(t.id);
                  return (
                    <label key={t.id} className="chip" style={{ cursor: 'pointer', background: selected ? 'var(--color-primary-subtle)' : undefined }}>
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={(e) =>
                          setCreateForm((f) => ({
                            ...f,
                            dependsOn: e.target.checked ? [...f.dependsOn, t.id] : f.dependsOn.filter((id) => id !== t.id),
                          }))
                        }
                        style={{ marginRight: 6 }}
                      />
                      {t.title}
                    </label>
                  );
                })}
              </div>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowCreate(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>{saving ? 'Creating…' : 'Create Task'}</button>
          </div>
        </form>
      </Modal>

      {/* Task Detail Modal */}
      <Modal
        open={Boolean(activeTask)}
        title={activeTask?.title ?? 'Task Details'}
        wide
        onClose={() => setActiveTask(null)}
      >
        {activeTask && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>
              {activeTask.description || 'No description provided.'}
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select
                  className="form-input"
                  disabled={!canEditTasks}
                  value={activeTask.status}
                  onChange={(e) => void handleUpdateTask(activeTask.id, { status: e.target.value })}
                >
                  {TASK_STATUSES.map((s) => <option key={s} value={s}>{taskStatusLabel[s]}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select
                  className="form-input"
                  disabled={!canEditTasks}
                  value={activeTask.priority}
                  onChange={(e) => void handleUpdateTask(activeTask.id, { priority: e.target.value })}
                >
                  {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Assignee</label>
                <select
                  className="form-input"
                  disabled={!canEditTasks}
                  value={activeTask.assignee?.id ?? ''}
                  onChange={(e) => void handleUpdateTask(activeTask.id, { assigneeId: e.target.value || undefined })}
                >
                  <option value="">Unassigned</option>
                  {members.map((m) => <option key={m.user.id} value={m.user.id}>{m.user.name}</option>)}
                </select>
              </div>
            </div>

            {/* Dependencies */}
            <div style={{ padding: 12, borderRadius: 10, background: 'var(--color-bg-secondary)' }}>
              <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8 }}>
                <AlertTriangle size={13} /> Task Dependencies
              </div>
              {activeTask.dependsOn.length === 0 ? (
                <p style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>No blocking dependencies.</p>
              ) : (
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                  {activeTask.dependsOn.map((depId) => (
                    <span key={depId} className="chip">
                      {taskById.get(depId)?.title ?? depId}
                      {canEditTasks && (
                        <button type="button" onClick={() => void handleRemoveDependency(depId)} style={{ background: 'none', border: 'none', cursor: 'pointer', marginLeft: 6 }}>
                          ×
                        </button>
                      )}
                    </span>
                  ))}
                </div>
              )}
              {canEditTasks && (
                <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                  <select className="form-input" value={newDepId} onChange={(e) => setNewDepId(e.target.value)} style={{ flex: 1, padding: '6px 10px', fontSize: 12 }}>
                    <option value="">Link prerequisite task…</option>
                    {tasks.filter((t) => t.id !== activeTask.id && !activeTask.dependsOn.includes(t.id)).map((t) => (
                      <option key={t.id} value={t.id}>{t.title}</option>
                    ))}
                  </select>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => void handleAddDependency()} disabled={!newDepId}>
                    Link
                  </button>
                </div>
              )}
            </div>

            {/* Attachments */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <strong style={{ fontSize: 13 }}><Paperclip size={13} /> Attachments ({taskFiles.length})</strong>
                {canEditTasks && (
                  <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                    <Upload size={12} /> {uploading ? 'Uploading…' : 'Attach File'}
                    <input type="file" hidden onChange={handleUploadFile} disabled={uploading} />
                  </label>
                )}
              </div>
              {taskFiles.map((f) => (
                <div key={f.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, padding: '6px 0' }}>
                  <a href={f.downloadUrl} target="_blank" rel="noreferrer">{f.name} ({formatBytes(f.size)})</a>
                </div>
              ))}
            </div>

            {/* Comments */}
            <div>
              <strong style={{ fontSize: 13 }}><MessageSquare size={13} /> Comments ({comments.length})</strong>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8, maxHeight: 200, overflowY: 'auto' }}>
                {comments.map((c) => (
                  <div key={c.id} style={{ padding: 10, borderRadius: 8, background: 'var(--color-bg-secondary)', fontSize: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <strong>{c.author.name}</strong>
                      <span style={{ color: 'var(--color-text-muted)' }}>{relativeTime(c.createdAt)}</span>
                    </div>
                    <div>{c.body}</div>
                  </div>
                ))}
              </div>
              {canEditTasks && (
                <form onSubmit={handleAddComment} style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Add a comment (mention with @firstName or @email)…"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    style={{ flex: 1 }}
                  />
                  <button type="submit" className="btn btn-primary btn-sm">Comment</button>
                </form>
              )}
            </div>

            {canDeleteTasks && (
              <div style={{ display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid var(--color-border)', paddingTop: 12 }}>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(activeTask)}>
                  <Trash2 size={13} /> Delete Task
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Task"
        message={`Delete task "${deleteTarget?.title}"?`}
        confirmLabel="Delete Task"
        danger
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleDeleteTask()}
      />
    </div>
  );
}
