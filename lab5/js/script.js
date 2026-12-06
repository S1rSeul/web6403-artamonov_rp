// Класс заявки
class ContactRequest {
    constructor({ name, email, topic, message}) {
        this.name = name;
        this.email = email;
        this.topic = topic;
        this.message = message;
        this.createdAt = new Date().toLocaleString('ru-RU');
    }

    print() {
        console.log('-'.repeat(50));
        console.log('Новая заявка с сайта-портфолио');
        console.log(`Имя:       ${this.name}`);
        console.log(`Email:     ${this.email}`);
        console.log(`Тема:      ${this.topic}`);
        console.log(`Сообщение: ${this.message}`);
        console.log(`Время:     ${this.createdAt}`);
    }
}

// Валидация формы
function initFormValidation() {
    const form = document.getElementById('contact-form');
    if (!form) return;

    const fields = {
        name: {
            input: document.getElementById('contact-name'),
            error: document.getElementById('error-name'),
            validate: (val) => val.trim().length >= 2 ? '' : 'Имя должно содержать минимум 2 символа'
        },
        email: {
            input: document.getElementById('contact-email'),
            error: document.getElementById('error-email'),
            validate: (val) => {
                const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                return re.test(val.trim()) ? '' : 'Введите корректный email (например, mail@example.com)';
            }
        },
        message: {
            input: document.getElementById('contact-message'),
            error: document.getElementById('error-message'),
            validate: (val) => val.trim().length >= 10 ? '' : 'Сообщение должно быть не короче 10 символов'
        },
        consent: {
            input: document.getElementById('contact-consent'),
            error: document.getElementById('error-consent'),
            validate: (checked) => checked ? '' : 'Необходимо согласие на обработку данных'
        }
    };

    const validateField = (fieldName) => {
        const field = fields[fieldName];
        const value = field.input.type === 'checkbox' ? field.input.checked : field.input.value;
        const errorText = field.validate(value);

        if (errorText) {
            field.error.textContent = errorText;
            field.error.classList.add('form__error--visible');
            field.input.classList.add(`form__${field.input.tagName.toLowerCase()}--invalid`);
            return false;
        } else {
            field.error.textContent = '';
            field.error.classList.remove('form__error--visible');
            field.input.classList.remove(`form__${field.input.tagName.toLowerCase()}--invalid`);
            return true;
        }
    };

    const resetErrors = () => {
        Object.keys(fields).forEach(key => {
            const field = fields[key];
            if (field.input) {
                field.input.classList.remove(`form__${field.input.tagName.toLowerCase()}--invalid`);
            }
            if (field.error) {
                field.error.textContent = '';
                field.error.classList.remove('form__error--visible');
            }
        });
    };

    Object.keys(fields).forEach(key => {
        const field = fields[key];
        field.input.addEventListener('input', () => validateField(key));
        field.input.addEventListener('change', () => validateField(key));
        field.input.addEventListener('blur', () => validateField(key));
    });

    return { form, fields, validateField, resetErrors };
}

// Отправка формы + асинхронный запрос
function initFormSubmit(validationContext) {
    const form = validationContext.form;
    const submitBtn = document.getElementById('submit-btn');
    const successMsg = document.getElementById('form-success');
    const serverErrorMsg = document.getElementById('form-server-error');

    form.addEventListener('submit', async (event) => {
        event.preventDefault();

        let isValid = true;
        Object.keys(validationContext.fields).forEach(key => {
            if (!validationContext.validateField(key)) isValid = false;
        });

        if (!isValid) return;

        const formData = new FormData(form);
        const request = new ContactRequest({
            name: formData.get('name').trim(),
            email: formData.get('email').trim(),
            topic: formData.get('topic'),
            message: formData.get('message').trim()
        });

        request.print();

        submitBtn.disabled = true;
        submitBtn.textContent = 'Отправка...';
        successMsg.hidden = true;
        serverErrorMsg.hidden = true;

        try {
            const response = await fetch('http://localhost:8000/contacts', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json;charset=utf-8'
                },
                body: JSON.stringify(request)
            });

            if (!response.ok) {
                throw new Error(`Ошибка сервера: ${response.status}`);
            }

            successMsg.hidden = false;
            form.reset();

            validationContext.resetErrors();

        } catch (error) {
            console.error('Ошибка отправки:', error);
            serverErrorMsg.hidden = false;
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Отправить сообщение';

            setTimeout(() => { successMsg.hidden = true; }, 5000);
        }
    });
}

// Асинхронное получение данных
async function fetchDynamicProjectsData() {
    const table = document.getElementById('dynamic-table');
    const tableBody = document.getElementById('dynamic-table-body');
    const loadingStatus = document.getElementById('loading-status');
    const errorStatus = document.getElementById('error-status');

    if (!table) return;

    loadingStatus.hidden = false;
    errorStatus.hidden = true;
    table.hidden = true;

    try {
        const response = await fetch('http://localhost:8000/projects');

        if (!response.ok) {
            throw new Error(`HTTP ошибка! статус: ${response.status}`);
        }

        const data = await response.json();
        const projects = data.data || data;

        tableBody.innerHTML = '';
        projects.forEach(item => {
            const tr = document.createElement('tr');
            tr.className = 'projects-table__row';
            tr.innerHTML = `
                <td class="projects-table__cell projects-table__cell--left">${item.id}</td>
                <td class="projects-table__cell projects-table__cell--center">${item.title}</td>
                <td class="projects-table__cell projects-table__cell--center">${item.year}</td>
                <td class="projects-table__cell projects-table__cell--right">${new Date().toLocaleTimeString('ru-RU')}</td>
            `;
            tableBody.appendChild(tr);
        });

        loadingStatus.hidden = true;
        table.hidden = false;

    } catch (error) {
        console.error('Ошибка при загрузке данных:', error);
        loadingStatus.hidden = true;
        errorStatus.hidden = false;
    }
}

// Инициализация
document.addEventListener('DOMContentLoaded', () => {
    const validationContext = initFormValidation();
    if (validationContext) {
        initFormSubmit(validationContext);
    }

    if (document.getElementById('dynamic-data-section')) {
        fetchDynamicProjectsData();

        // const FIVE_MINUTES = 5 * 60 * 1000;
        const TEN_SECONDS = 10000;
        // setInterval(fetchDynamicProjectsData, FIVE_MINUTES);
        setInterval(fetchDynamicProjectsData, TEN_SECONDS);
    }
});