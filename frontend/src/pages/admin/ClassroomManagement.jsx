import React, { useEffect, useState } from 'react';
import { Building2 } from 'lucide-react';
import api from '../../api/axios';
import LoadingSpinner from '../../components/LoadingSpinner';
import { toast } from '../../components/Alert';
import Modal from '../../components/Modal';

const EMPTY_FORM = { roomNumber: '', capacity: '', description: '' };

/**
 * Admin Classroom Management — CRUD for classrooms.
 */
export default function ClassroomManagement() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchRooms = async () => {
    try {
      const { data } = await api.get('/classrooms');
      setRooms(data.data || []);
    } catch {
      toast('Failed to load classrooms.', 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchRooms(); }, []);

  const validate = () => {
    const e = {};
    if (!form.roomNumber.trim()) e.roomNumber = 'Room number is required';
    if (!form.capacity || Number(form.capacity) <= 0) e.capacity = 'Capacity must be a positive number';
    return e;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((er) => ({ ...er, [name]: '' }));
  };

  const startAdd = () => { setForm(EMPTY_FORM); setEditing(null); setErrors({}); setShowForm(true); };
  const startEdit = (r) => {
    setForm({ roomNumber: r.roomNumber, capacity: r.capacity, description: r.description || '' });
    setEditing(r._id);
    setErrors({});
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const e2 = validate();
    if (Object.keys(e2).length) { setErrors(e2); return; }
    setSubmitting(true);
    try {
      const payload = { ...form, capacity: Number(form.capacity) };
      if (editing) {
        const { data } = await api.put(`/classrooms/${editing}`, payload);
        setRooms((rs) => rs.map((r) => r._id === editing ? data.data : r));
        toast('Classroom updated!', 'success');
      } else {
        const { data } = await api.post('/classrooms', payload);
        setRooms((rs) => [...rs, data.data]);
        toast('Classroom added!', 'success');
      }
      setShowForm(false);
    } catch (err) {
      toast(err.response?.data?.message || 'Save failed.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/classrooms/${deleteTarget}`);
      setRooms((rs) => rs.filter((r) => r._id !== deleteTarget));
      toast('Classroom deleted.', 'success');
    } catch {
      toast('Delete failed.', 'danger');
    } finally {
      setDeleteTarget(null);
    }
  };

  if (loading) return <LoadingSpinner message="Loading classrooms..." />;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title"><Building2 size={24} /> Classroom Management</h1>
          <p className="page-subtitle">{rooms.length} classrooms configured</p>
        </div>
        <button className="btn btn-primary" onClick={startAdd}>+ Add Classroom</button>
      </div>

      {showForm && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <div className="card-header">
            <h2 className="card-title">{editing ? 'Edit Classroom' : 'New Classroom'}</h2>
            <button className="btn-icon" onClick={() => setShowForm(false)}>×</button>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Room Number</label>
                <input
                  name="roomNumber"
                  className={`form-control${errors.roomNumber ? ' is-invalid' : ''}`}
                  value={form.roomNumber}
                  onChange={handleChange}
                  placeholder="e.g. A-101"
                />
                {errors.roomNumber && <span className="form-error">{errors.roomNumber}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Capacity</label>
                <input
                  name="capacity"
                  type="number"
                  min="1"
                  className={`form-control${errors.capacity ? ' is-invalid' : ''}`}
                  value={form.capacity}
                  onChange={handleChange}
                  placeholder="e.g. 60"
                />
                {errors.capacity && <span className="form-error">{errors.capacity}</span>}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Description / Equipment</label>
              <input
                name="description"
                className="form-control"
                value={form.description}
                onChange={handleChange}
                placeholder="e.g. Projector, Smart Board, AC"
              />
            </div>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Saving...' : editing ? 'Update Classroom' : 'Create Classroom'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>Room Number</th>
                <th>Capacity</th>
                <th>Description</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rooms.length === 0 ? (
                <tr><td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No classrooms yet</td></tr>
              ) : rooms.map((r) => (
                <tr key={r._id}>
                  <td><strong>{r.roomNumber}</strong></td>
                  <td>{r.capacity} seats</td>
                  <td>{r.description || '—'}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => startEdit(r)}>Edit</button>
                      <button className="btn btn-danger btn-sm" onClick={() => setDeleteTarget(r._id)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={!!deleteTarget}
        title="Delete Classroom"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        confirmLabel="Delete"
        confirmVariant="btn-danger"
      >
        <p>Are you sure you want to delete this classroom?</p>
      </Modal>
    </div>
  );
}
