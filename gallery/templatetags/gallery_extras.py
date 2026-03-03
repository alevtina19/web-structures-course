from django import template

register = template.Library()

@register.simple_tag(takes_context=True)
def param_replace(context, **kwargs):
    # Берем request автоматически из контекста
    d = context['request'].GET.copy()
    
    # Обновляем или добавляем новые параметры (например, page=2)
    for k, v in kwargs.items():
        d[k] = v
        
    # Возвращаем готовую строку для URL
    return d.urlencode()
