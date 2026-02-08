from django.shortcuts import render  # ← render вместо HttpResponse

def home(request):
    fake_database = [
        {'id': 1, 'name': 'Sci-Fi Helmet', 'file_size': '15 MB'},
        {'id': 2, 'name': 'Old Chair', 'file_size': '2 MB'},
        {'id': 3, 'name': 'Cyber Truck', 'file_size': '10 MB'},
    ]

    # 1. Готовим данные (Context)
    
    context_data = {
        'page_title': 'Главная Галерея',
        'assets': fake_database,  # попробуйте 5 для проверки условия
    }
    # 2. Рендерим шаблон с данными
    return render(request, 'gallery/index.html', context_data)

def about(request):
    return HttpResponse("Курс Web Структуры")  # оставляем как есть