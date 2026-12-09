package main

import (
	"fmt"
	"math"
	"strings"
)

type Product struct {
	ID        int
	SKU       string
	Name      string
	Price     int
	OldPrice  int
	Badge     string
	Available bool
}

type DiscountResult struct {
	Amount     int
	Percent    int
	FinalPrice int
}

// FormatPrice форматирует цену с пробелами между разрядами и добавляет «руб.».
func FormatPrice(num int) string {
	negative := num < 0
	if negative {
		num = -num
	}
	s := fmt.Sprintf("%d", num)
	var b strings.Builder
	if negative {
		b.WriteByte('-')
	}
	rem := len(s) % 3
	if rem > 0 {
		b.WriteString(s[:rem])
		if len(s) > rem {
			b.WriteByte(' ')
		}
	}
	for i := rem; i < len(s); i += 3 {
		if i > rem {
			b.WriteByte(' ')
		}
		b.WriteString(s[i : i+3])
	}
	b.WriteString(" руб.")
	return b.String()
}

// CalculateDiscount вычисляет размер скидки в рублях и процентах
// (принимает либо старую цену > текущей, либо процент скидки 1..100).
func CalculateDiscount(price, oldPriceOrPercent int) DiscountResult {
	if oldPriceOrPercent > price {
		amount := oldPriceOrPercent - price
		percent := int(math.Round(float64(amount) / float64(oldPriceOrPercent) * 100))
		return DiscountResult{Amount: amount, Percent: percent, FinalPrice: price}
	}
	if oldPriceOrPercent > 0 && oldPriceOrPercent <= 100 {
		amount := int(math.Round(float64(price*oldPriceOrPercent) / 100))
		finalPrice := price - amount
		if finalPrice < 0 {
			finalPrice = 0
		}
		return DiscountResult{Amount: amount, Percent: oldPriceOrPercent, FinalPrice: finalPrice}
	}
	return DiscountResult{Amount: 0, Percent: 0, FinalPrice: price}
}

// GetProductStatus определяет текстовый статус товара по наличию, скидке и бейджу.
func GetProductStatus(p Product) string {
	if !p.Available {
		return "Нет в наличии"
	}
	if p.OldPrice > p.Price {
		return "В наличии со скидкой"
	}
	if p.Badge == "Новинка" {
		return "В наличии (Новинка)"
	}
	if p.Badge == "Хит" {
		return "В наличии (Хит продаж)"
	}
	return "В наличии"
}

// GetProductSummary формирует краткое описание товара одной строкой.
func GetProductSummary(p Product) string {
	discount := CalculateDiscount(p.Price, p.OldPrice)
	discountPart := ""
	if discount.Amount > 0 {
		discountPart = fmt.Sprintf(" (скидка %d%%, −%s)", discount.Percent, FormatPrice(discount.Amount))
	}
	return fmt.Sprintf("%s [%s] — %s%s • %s", p.Name, p.SKU, FormatPrice(p.Price), discountPart, GetProductStatus(p))
}

func main() {
	sampleProducts := []Product{
		{
			ID:        1,
			SKU:       "PC-4070S",
			Name:      "Видеокарта Palit GeForce RTX 4070 SUPER JetStream OC 12GB",
			Price:     83490,
			OldPrice:  88990,
			Badge:     "Хит",
			Available: true,
		},
		{
			ID:        5,
			SKU:       "PC-5060TI",
			Name:      "Видеокарта PNY GeForce RTX 5060 Ti Overclocked 16GB",
			Price:     56990,
			OldPrice:  0,
			Badge:     "Новинка",
			Available: true,
		},
		{
			ID:        12,
			SKU:       "PC-7800XT",
			Name:      "Видеокарта XFX AMD Radeon RX 7800 XT Speedster QICK 16GB",
			Price:     58490,
			OldPrice:  0,
			Badge:     "",
			Available: false,
		},
	}

	fmt.Println("=== CoreMirea — проверка Go-функций (цена, скидка, статус, описание) ===")
	for _, item := range sampleProducts {
		discount := CalculateDiscount(item.Price, item.OldPrice)
		fmt.Printf("\n[%s]\n", item.SKU)
		fmt.Printf("  Цена:     %s\n", FormatPrice(item.Price))
		fmt.Printf("  Скидка:   %d%% (−%s), итог: %s\n", discount.Percent, FormatPrice(discount.Amount), FormatPrice(discount.FinalPrice))
		fmt.Printf("  Статус:   %s\n", GetProductStatus(item))
		fmt.Printf("  Описание: %s\n", GetProductSummary(item))
	}
}
