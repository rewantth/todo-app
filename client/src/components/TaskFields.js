import { MAX_CATEGORY_LENGTH, PRIORITIES } from "../utils/todos"

// Due date, priority and category inputs, shared by the add and edit forms.
export const TaskFields = ({ idPrefix, values, onChange, categories }) => (
  <div className="task-fields">
    <div className="field">
      <label htmlFor={`${idPrefix}-due`}>Due date</label>
      <input
        id={`${idPrefix}-due`}
        type="date"
        value={values.dueDate}
        onChange={(event) => onChange({ dueDate: event.target.value })}
      />
    </div>
    <div className="field">
      <label htmlFor={`${idPrefix}-priority`}>Priority</label>
      <select
        id={`${idPrefix}-priority`}
        value={values.priority}
        onChange={(event) => onChange({ priority: event.target.value })}
      >
        {PRIORITIES.map(({ value, label }) => (
          <option key={value} value={value}>{label}</option>
        ))}
      </select>
    </div>
    <div className="field">
      <label htmlFor={`${idPrefix}-category`}>Category</label>
      <input
        id={`${idPrefix}-category`}
        type="text"
        list={`${idPrefix}-categories`}
        maxLength={MAX_CATEGORY_LENGTH}
        placeholder="e.g. Work"
        autoComplete="off"
        value={values.category}
        onChange={(event) => onChange({ category: event.target.value })}
      />
      <datalist id={`${idPrefix}-categories`}>
        {categories.map((name) => <option key={name} value={name} />)}
      </datalist>
    </div>
  </div>
)
