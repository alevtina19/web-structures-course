from django.shortcuts import render, redirect  # ← render вместо HttpResponse
from .models import Asset # Импортируем модель, чтобы спрашивать данные
from .forms import AssetForm # Импортируем нашу новую форму
from django.contrib import messages
import base64
from django.core.files.base import ContentFile # Обертка для сохранения файлов
from django.utils import timezone
from datetime import timedelta
from django.core.paginator import Paginator # 1. Импорт
from django.contrib import messages # Импорт


def home(request):
    # 1. Получаем параметры из URL
    search_query = request.GET.get('q', '')
    ordering = request.GET.get('ordering', 'new') 
    days = request.GET.get('days') # <--- НОВОЕ: получаем параметр days

    # 2. Базовый запрос
    assets = Asset.objects.all()

    # 3. Применяем поиск
    if search_query:
        assets = assets.filter(title__icontains=search_query)

    # --- НОВОЕ: Применяем фильтр по дате (Домашнее задание) ---
    if days:
        try:
            days_int = int(days)
            time_threshold = timezone.now() - timedelta(days=days_int)
            assets = assets.filter(created_at__gte=time_threshold)
        except ValueError:
            pass # Если передали не число, игнорируем
    # -----------------------------------------------------------

       # 4. Применяем сортировку и фильтрацию по дате
    if ordering == 'old':
        assets = assets.order_by('created_at') # От старых к новым
    elif ordering == 'name':
        assets = assets.order_by('title')      # По алфавиту
    elif ordering == 'today':                  # <--- НОВЫЙ БЛОК
        # Вычисляем время "24 часа назад"
        time_threshold = timezone.now() - timedelta(days=1)
        # Фильтруем (оставляем только свежие) и сортируем
        assets = assets.filter(created_at__gte=time_threshold).order_by('-created_at')
    else:
        # По умолчанию (new) - свежие сверху
        assets = assets.order_by('-created_at')
    paginator = Paginator(assets, 2)
    # Получаем номер страницы из URL (например, ?page=2)
    page_number = request.GET.get('page')
    # Получаем конкретный кусочек данных (объект Page)
    page_obj = paginator.get_page(page_number)


    # 5. Отдаем результат
    context_data = {
        'page_title': 'Главная Галерея',
        'page_obj': page_obj, # <-- ВМЕСТО НЕЁ ЭТУ

    }

    return render(request, 'gallery/index.html', context_data)

def about(request):
    return render(request, 'gallery/about.html' )

def upload(request):
    if request.method == 'POST':
        form = AssetForm(request.POST, request.FILES)
        if form.is_valid():
            # 1. Создаем объект, но пока НЕ сохраняем в базу (commit=False)
            new_asset = form.save(commit=False)
           
            # 2. Обрабатываем картинку из скрытого поля
            image_data = request.POST.get('image_data')  # Получаем строку Base64
            
            if image_data:
                # Формат строки: "data:image/jpeg;base64,/9j/4AAQSkZJRg..."
                # Нам нужно отрезать заголовок "data:image/jpeg;base64,"
                format, imgstr = image_data.split(';base64,')
                ext = format.split('/')[1]  # получаем "jpeg"
                
                # Декодируем текст в байты
                data = base64.b64decode(imgstr)
                
                # Создаем имя файла (берем имя модели + .jpg)
                file_name = f"{new_asset.title}_thumb.{ext}"
                
                # Сохраняем байты в поле image
                # ContentFile превращает байты в объект, который понимает Django FileField
                new_asset.image.save(file_name, ContentFile(data), save=False)
            
            # 3. Финальное сохранение в БД
            new_asset.save()
 # ДОБАВЛЯЕМ СООБЩЕНИЕ
            messages.success(request, f'Модель "{new_asset.title}" успешно загружена!')
           
            return redirect('home')
    else:
        form = AssetForm()
    
    return render(request, 'gallery/upload.html', {'form': form})
