//go:build !js

package main

import "fmt"

func main() {
	fmt.Println("=== CoreMirea — проверка Go-функций (цена, скидка, статус, описание) ===")
	for _, item := range SampleProducts() {
		discount := CalculateDiscount(item.Price, item.OldPrice)
		fmt.Printf("\n[%s]\n", item.SKU)
		fmt.Printf("  Цена:     %s\n", FormatPrice(item.Price))
		fmt.Printf("  Скидка:   %d%% (−%s), итог: %s\n", discount.Percent, FormatPrice(discount.Amount), FormatPrice(discount.FinalPrice))
		fmt.Printf("  Статус:   %s\n", GetProductStatus(item))
		fmt.Printf("  Описание: %s\n", GetProductSummary(item))
	}
}
